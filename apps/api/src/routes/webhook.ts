
import { Router, type Request, type Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import pool from "../config/database.js";
import {
  consumeInventory,
} from "../services/inventory.js";

import type { RefundStatus } from "../services/refunds.js";

const router = Router();

function safeCompare(expected: string, received: string): boolean {
  if (
    !/^[0-9a-f]{128}$/i.test(expected) ||
    !/^[0-9a-f]{128}$/i.test(received)
  ) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

function verifyLegacySignature(
  rawBody: Buffer,
  signature: string,
  secretKey: string
): boolean {
  const expected = createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  return safeCompare(expected, signature);
}

function verifyNewSignature(
  rawBody: Buffer,
  signatureHeader: string,
  signingSecret: string
): boolean {
  const parts = signatureHeader.split(",");

  let timestamp: number | null = null;
  const signatures: string[] = [];

  for (const part of parts) {
    const separator = part.indexOf("=");

    if (separator === -1) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (key === "t") {
      if (timestamp !== null || !/^\d+$/.test(value)) {
        return false;
      }

      timestamp = Number(value);
    }

    if (key === "v1") {
      const colonIndex = value.indexOf(":");
      const signature =
        colonIndex >= 0 ? value.slice(colonIndex + 1) : value;

      if (/^[0-9a-f]{128}$/i.test(signature)) {
        signatures.push(signature);
      }
    }
  }

  if (timestamp === null || signatures.length === 0) {
    return false;
  }

  const currentTimestamp = Math.floor(Date.now() / 1000);

  if (Math.abs(currentTimestamp - timestamp) > 300) {
    return false;
  }

  const expected = createHmac("sha512", signingSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest("hex");

  return signatures.some((signature) =>
    safeCompare(expected, signature)
  );
}

router.post("/", async (req: Request, res: Response) => {
  const rawBody = req.body;

  if (!Buffer.isBuffer(rawBody)) {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook request body.",
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET;

  const newSignature = req.header("paystack-signature");
  const legacySignature = req.header("x-paystack-signature");

  let signatureValid = false;

  if (newSignature && signingSecret) {
    signatureValid = verifyNewSignature(
      rawBody,
      newSignature,
      signingSecret
    );
  } else if (legacySignature && secretKey) {
    signatureValid = verifyLegacySignature(
      rawBody,
      legacySignature,
      secretKey
    );
  }

  if (!signatureValid) {
    return res.status(401).json({
      success: false,
      message: "Invalid webhook signature.",
    });
  }

  let event: {
    event?: string;
    data?: {
      reference?: string;
      amount?: number;
      currency?: string;
      status?: string;
      id?: number;
      refund_reference?: string | null;
      transaction_reference?: string;
    };
  };

  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook payload.",
    });
  }

   const refundEventStatuses: Record<string, RefundStatus> = {
    "refund.pending": "pending",
    "refund.processing": "processing",
    "refund.needs-attention": "needs-attention",
    "refund.processed": "processed",
    "refund.failed": "failed",
  };

  const refundStatus = event.event
    ? refundEventStatuses[event.event]
    : undefined;

  if (refundStatus) {
    const refundReference = event.data?.refund_reference;
    const providerId = event.data?.id;

    if (!refundReference && !providerId) {
      console.error("Paystack refund webhook has no matching identifier.");
      return res.sendStatus(200);
    }

    const refundClient = await pool.connect();

    try {
      await refundClient.query("BEGIN");

      const result = await refundClient.query(
        `SELECT id, status
         FROM refunds
         WHERE reference = $1
            OR provider_refund_id = $2
         FOR UPDATE`,
        [refundReference ?? null, providerId ? String(providerId) : null]
      );

      if (!result.rowCount) {
        await refundClient.query("COMMIT");
        console.warn("Unmatched Paystack refund webhook:", refundReference);
        return res.sendStatus(200);
      }

      if ((result.rowCount ?? 0) > 1) {
        throw new Error("AMBIGUOUS_REFUND_WEBHOOK");
      }

      const refund = result.rows[0];
      const previousStatus = refund.status;

      if (previousStatus !== "processed" && previousStatus !== refundStatus) {
        await refundClient.query(
          `UPDATE refunds
           SET status = $2,
               provider_refund_id = COALESCE($3, provider_refund_id),
               processed_at = CASE
                 WHEN $2::varchar = 'processed' THEN NOW()
                 ELSE processed_at
               END,
               updated_at = NOW()
           WHERE id = $1`,
          [
            refund.id,
            refundStatus,
            providerId ? String(providerId) : null,
          ]
        );

        await refundClient.query(
          `INSERT INTO refund_status_history (
             refund_id, previous_status, new_status,
             changed_by, source, note
           )
           VALUES ($1, $2, $3, NULL, 'paystack', $4)`,
          [
            refund.id,
            previousStatus,
            refundStatus,
            `Paystack webhook: ${event.event}`,
          ]
        );
      }

      await refundClient.query("COMMIT");
      return res.sendStatus(200);
    } catch (error) {
      await refundClient.query("ROLLBACK");
      throw error;
    } finally {
      refundClient.release();
    }
  }

  if (event.event !== "charge.success") {
    return res.sendStatus(200);
  }

  const reference = event.data?.reference;
  const amount = event.data?.amount;
  const currency = event.data?.currency;
  const transactionStatus = event.data?.status;

  if (transactionStatus !== "success") {
    return res.sendStatus(200);
  }

  if (
    typeof reference !== "string" ||
    !/^EXE-PAY-[A-Za-z0-9-]{1,90}$/.test(reference) ||
    !Number.isSafeInteger(amount) ||
    typeof currency !== "string" ||
    currency !== "NGN"
  ) {
    return res.status(400).json({
      success: false,
      message: "Incomplete or invalid payment notification.",
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Lock the payment first, matching the verification route.
    const paymentResult = await client.query(
      `SELECT
        payments.id,
        payments.order_id,
        payments.amount,
        payments.currency,
        payments.status,
        orders.status AS order_status,
        orders.paid_payment_id,
        orders.order_number
      FROM payments
      INNER JOIN orders ON orders.id = payments.order_id
      WHERE payments.reference = $1
      FOR UPDATE OF payments, orders`,
      [reference]
    );

    if (paymentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(200).json({
        success: true,
        message: "Payment reference not found. Notification acknowledged.",
      });
    }

    const payment = paymentResult.rows[0];

    const expectedAmount = Math.round(Number(payment.amount) * 100);

    if (
      amount !== expectedAmount ||
      currency !== payment.currency
    ) {
      await client.query("ROLLBACK");

      console.error(
        "Paystack webhook payment mismatch:",
        reference
      );

      return res.status(400).json({
        success: false,
        message: "Payment details do not match the order.",
      });
    }

    // Another payment attempt has already settled this order.
      // Record this successful charge without consuming inventory again.
      if (
        payment.paid_payment_id !== null &&
        Number(payment.paid_payment_id) !== Number(payment.id)
      ) {
        await client.query(
          `UPDATE payments
          SET status = 'success',
              paid_at = COALESCE(paid_at, NOW())
          WHERE id = $1`,
          [payment.id]
        );

        await client.query("COMMIT");

        console.warn(
          "Duplicate successful payment requires reconciliation:",
          payment.order_number,
          reference
        );

        return res.sendStatus(200);
      }

    // A previously confirmed payment must never be downgraded.
    if (payment.status === "success") {
      await consumeInventory(
        client,
        String(payment.order_id),
        reference
      );
      await client.query("COMMIT");
      return res.sendStatus(200);
    }

    await consumeInventory(
      client,
      String(payment.order_id),
      reference
    );

    await client.query(
      `UPDATE payments
       SET status = 'success',
           paid_at = COALESCE(paid_at, NOW())
       WHERE reference = $1`,
      [reference]
    );

    await client.query(
     `UPDATE orders
        SET status = CASE
              WHEN status = 'pending' THEN 'paid'
              ELSE status
            END,
            paid_payment_id = COALESCE(paid_payment_id, $2),
            updated_at = NOW()
        WHERE id = $1`,
      [payment.order_id, payment.id]
    );

    await client.query("COMMIT");

    return res.sendStatus(200);
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Webhook rollback failed:", rollbackError);
      }
    }

    console.error("Paystack webhook processing failed:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed.",
    });
  } finally {
    client?.release();
  }
});

export default router;
