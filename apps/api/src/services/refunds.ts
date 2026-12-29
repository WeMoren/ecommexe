

import type { PoolClient } from "pg";
import pool from "../config/database.js";
import { 
    createPaystackRefund,
    getPaystackRefund,
 } from "./paystackRefunds.js";
import { randomUUID } from "node:crypto";



export type CreateRefundInput = {
  orderId: string;
  paymentId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
  requestedBy: string;
};

export type RefundStatus =
  | "pending"
  | "processing"
  | "needs-attention"
  | "processed"
  | "failed";

type RefundRecord = {
  id: string;
  payment_id: string;
  amount: string;
  currency: string;
  reference: string;
  status: RefundStatus;
  reason: string;
  idempotency_key: string;
};

function createRefundReference(): string {
  return `EXE_REFUND_${randomUUID()}`;
}

export async function reserveRefund(
  input: CreateRefundInput
): Promise<RefundRecord> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

        if (
      !Number.isFinite(input.amount) ||
      input.amount <= 0 ||
      typeof input.reason !== "string" ||
      !input.reason.trim() ||
      input.reason.length > 2000 ||
      typeof input.idempotencyKey !== "string" ||
      !input.idempotencyKey.trim() ||
      input.idempotencyKey.length > 100
    ) {
      throw new Error("INVALID_REFUND_INPUT");
    }

    // Lock the payment and order to prevent concurrent over-refunds.
    const paymentResult = await client.query(
      `SELECT
         p.id,
         p.order_id,
         p.reference,
         p.amount,
         p.currency,
         p.status,
         p.provider,
         o.paid_payment_id
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE p.id = $1 AND p.order_id = $2
       FOR UPDATE OF p, o`,
      [input.paymentId, input.orderId]
    );

    if (paymentResult.rowCount === 0) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    const payment = paymentResult.rows[0];

    if (payment.status !== "success") {
      throw new Error("PAYMENT_NOT_SUCCESSFUL");
    }

    if (payment.provider !== "paystack" || payment.currency !== "NGN") {
      throw new Error("UNSUPPORTED_REFUND_PAYMENT");
    }

      
    // Return an existing request when the same idempotency key is reused.
    const existingResult = await client.query<RefundRecord>(
      `SELECT
         id, payment_id, amount, currency,
         reference, status, reason, idempotency_key
       FROM refunds
       WHERE idempotency_key = $1`,
      [input.idempotencyKey]
    );

    if (existingResult.rowCount) {
      const existing = existingResult.rows[0];

      if (
        existing.payment_id !== input.paymentId ||
        Number(existing.amount) !== input.amount
      ) {
        throw new Error("IDEMPOTENCY_KEY_CONFLICT");
      }

      await client.query("COMMIT");
      return existing;
    }

    const amountInKobo = Math.round(input.amount * 100);

    if (
      !Number.isSafeInteger(amountInKobo) ||
      amountInKobo <= 0 ||
      Math.abs(input.amount * 100 - amountInKobo) > 0.000001
    ) {
      throw new Error("INVALID_REFUND_AMOUNT");
    }

    // Pending and processing refunds also reserve refundable balance.
    const totalsResult = await client.query(
      `SELECT
         COALESCE(
           SUM(amount) FILTER (WHERE status <> 'failed'),
           0
         ) AS reserved_amount
       FROM refunds
       WHERE payment_id = $1`,
      [input.paymentId]
    );

    const alreadyReserved = Number(
      totalsResult.rows[0].reserved_amount
    );
    const refundableBalance = Number(payment.amount) - alreadyReserved;

    if (input.amount > refundableBalance) {
      throw new Error("REFUND_EXCEEDS_REMAINING_BALANCE");
    }

    const reference = createRefundReference();

    const refundResult = await client.query<RefundRecord>(
      `INSERT INTO refunds (
         payment_id,
         amount,
         currency,
         reference,
         idempotency_key,
         reason,
         requested_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING
         id, payment_id, amount, currency,
         reference, status, reason, idempotency_key`,
      [
        input.paymentId,
        input.amount,
        payment.currency,
        reference,
        input.idempotencyKey,
        input.reason.trim(),
        input.requestedBy,
      ]
    );

    const refund = refundResult.rows[0];

    await client.query(
      `INSERT INTO refund_status_history (
         refund_id,
         previous_status,
         new_status,
         changed_by,
         source,
         note
       )
       VALUES ($1, NULL, 'pending', $2, 'admin', $3)`,
      [refund.id, input.requestedBy, "Refund request created."]
    );

    await client.query("COMMIT");

    return refund;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


  //Processing function
export async function processRefund(
  refundId: string,
  request: typeof fetch = fetch
): Promise<RefundStatus> {
  const client = await pool.connect();

  let refund: {
    id: string;
    amount: string;
    reference: string;
    reason: string;
    payment_reference: string;
    status: RefundStatus;
  };

  let isReconciliation = false;

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT
         r.id,
         r.amount,
         r.reference,
         r.reason,
         r.status,
         p.reference AS payment_reference
       FROM refunds r
       JOIN payments p ON p.id = r.payment_id
       WHERE r.id = $1
       FOR UPDATE OF r`,
      [refundId]
    );

    if (result.rowCount === 0) {
      throw new Error("REFUND_NOT_FOUND");
    }

    const record = result.rows[0];

    if (
    record.status !== "pending" &&
    record.status !== "needs-attention"
    ) {
    throw new Error("REFUND_NOT_PROCESSABLE");
  }

isReconciliation = record.status === "needs-attention";

refund = record;

    if (!isReconciliation) {
  await client.query(
    `UPDATE refunds
     SET status = 'processing', updated_at = NOW()
     WHERE id = $1`,
    [refundId]
  );

  await client.query(
    `INSERT INTO refund_status_history (
       refund_id, previous_status, new_status,
       changed_by, source, note
     )
     VALUES ($1, 'pending', 'processing', NULL, 'system', $2)`,
    [refundId, "Submitting refund to Paystack."]
  );
}

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  let nextStatus: RefundStatus;
  let note: string;
  let providerRefundId: string | null = null;

  try {
  if (isReconciliation) {
    const result = await getPaystackRefund(refund.reference, request);

    const existingRefund = result.data?.find(
      (item) => item.reference === refund.reference
    );

    if (
      result.success &&
      existingRefund?.status &&
      ["pending", "processing", "needs-attention", "processed", "failed"]
        .includes(existingRefund.status)
    ) {
      nextStatus = existingRefund.status as RefundStatus;
      note = `Reconciled with Paystack: ${result.message}`;
      providerRefundId = existingRefund.id
        ? String(existingRefund.id)
        : existingRefund.reference ?? null;
    } else {
      nextStatus = "needs-attention";
      note = result.success
        ? "Paystack has no matching refund. Manual reconciliation is required; no new refund was submitted."
        : `Paystack lookup failed: ${result.message}`;
    }
  } else {
    const result = await createPaystackRefund(
      {
        transaction: refund.payment_reference,
        amount: Math.round(Number(refund.amount) * 100),
        reference: refund.reference,
        reason: refund.reason,
      },
      request
    );

    const providerStatus = result.data?.status;

    if (!result.success) {
      if (result.httpStatus >= 500 || result.httpStatus === 0) {
        nextStatus = "needs-attention";
      } else {
        nextStatus = "failed";
      }

      note = result.message;
    } else if (
      providerStatus &&
      ["pending", "processing", "needs-attention", "processed", "failed"]
        .includes(providerStatus)
    ) {
      nextStatus = providerStatus as RefundStatus;
      note = result.message;
      providerRefundId = result.data?.id
        ? String(result.data.id)
        : result.data?.reference ?? null;
    } else {
      nextStatus = "needs-attention";
      note = "Paystack accepted the request but returned an unknown status.";
    }
  }
} catch (error) {
  nextStatus = "needs-attention";
  note =
    error instanceof Error
      ? `Provider request outcome is uncertain: ${error.message}`
      : "Provider request outcome is uncertain.";
}

  const updateClient = await pool.connect();

  try {
    await updateClient.query("BEGIN");

    const currentResult = await updateClient.query(
      `SELECT status
       FROM refunds
       WHERE id = $1
       FOR UPDATE`,
      [refundId]
    );

    if (currentResult.rowCount === 0) {
      throw new Error("REFUND_NOT_FOUND");
    }

    const previousStatus = currentResult.rows[0].status;

    const expectedCurrentStatus = isReconciliation
        ? "needs-attention"
        : "processing";

        if (previousStatus !== expectedCurrentStatus) {
        await updateClient.query("COMMIT");
        return previousStatus as RefundStatus;
        }

    await updateClient.query(
      `UPDATE refunds
       SET status = $2,
           provider_refund_id = COALESCE($3, provider_refund_id),
           processed_at = CASE
             WHEN $2::varchar = 'processed' THEN NOW()
             ELSE processed_at
           END,
           updated_at = NOW()
       WHERE id = $1`,
      [refundId, nextStatus, providerRefundId]
    );
  if (previousStatus !== nextStatus) {
    await updateClient.query(
      `INSERT INTO refund_status_history (
         refund_id, previous_status, new_status,
         changed_by, source, note
       )
       VALUES ($1, $2, $3, NULL, 'system', $4)`,
      [refundId, previousStatus, nextStatus, note]
    );
   }
    await updateClient.query("COMMIT");

    return nextStatus;
  } catch (error) {
    await updateClient.query("ROLLBACK");
    throw error;
  } finally {
    updateClient.release();
  }
}  
