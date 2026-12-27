
import { Router } from "express";
import pool from "../config/database.js";
import {
  consumeInventory,
  releaseInventory,
} from "../services/inventory.js";

const router = Router();

const allowedStatuses = new Set([
  "pending",
  "ongoing",
  "abandoned",
  "failed",
  "success",
]);

router.get("/verify", async (req, res) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey || !secretKey.startsWith("sk_test_")) {
    return res.status(503).json({
      success: false,
      message: "Payment verification is not configured.",
    });
  }

  const reference =
    typeof req.query.reference === "string"
      ? req.query.reference.trim()
      : "";

  if (
    !reference ||
    reference.length > 100 ||
    !/^EXE-PAY-[A-Za-z0-9-]+$/.test(reference)
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid payment reference is required.",
    });
  }

  try {
    const paymentResult = await pool.query(
      `SELECT
        payments.order_id,
        payments.amount,
        payments.currency,
        payments.status AS payment_status,
        orders.order_number
       FROM payments
       INNER JOIN orders ON orders.id = payments.order_id
       WHERE payments.reference = $1
       LIMIT 1`,
      [reference]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    const payment = paymentResult.rows[0];

    if (payment.payment_status === "success") {
      return res.status(200).json({
        success: true,
        message: "Payment has already been verified.",
        order: {
          orderNumber: payment.order_number,
          status: "paid",
        },
      });
    }

    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    const paystackData = (await paystackResponse.json()) as {
      status?: boolean;
      message?: string;
      data?: {
        status?: string;
        reference?: string;
        amount?: number;
        currency?: string;
      };
    };

    if (!paystackResponse.ok || !paystackData.status) {
      return res.status(502).json({
        success: false,
        message: "Unable to verify payment with Paystack.",
      });
    }

    const transaction = paystackData.data;

    if (
      !transaction ||
      transaction.reference !== reference ||
      transaction.amount !== Math.round(Number(payment.amount) * 100) ||
      transaction.currency !== payment.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details could not be verified.",
      });
    }

    const transactionStatus = transaction.status;

    if (
      !transactionStatus ||
      !allowedStatuses.has(transactionStatus)
    ) {
      return res.status(502).json({
        success: false,
        message: "Paystack returned an unrecognized payment status.",
      });
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

     const lockedPayment = await client.query(
        `SELECT
          payments.id,
          payments.status,
          payments.order_id,
          orders.status AS order_status,
          orders.paid_payment_id
        FROM payments
        INNER JOIN orders ON orders.id = payments.order_id
        WHERE payments.reference = $1
        FOR UPDATE OF payments, orders`,
        [reference]
      );

      if (lockedPayment.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Payment record not found.",
        });
      }

      const currentPayment = lockedPayment.rows[0];

      // Another payment attempt has already settled this order.
      // Record this successful charge without consuming inventory again.
      if (
        transactionStatus === "success" &&
        currentPayment.paid_payment_id !== null &&
        Number(currentPayment.paid_payment_id) !== Number(currentPayment.id)
      ) {
        await client.query(
          `UPDATE payments
          SET status = 'success',
              paid_at = COALESCE(paid_at, NOW())
          WHERE id = $1`,
          [currentPayment.id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
          success: true,
          message:
            "Payment succeeded, but this order was already settled by another payment attempt. This payment requires reconciliation.",
          order: {
            orderNumber: payment.order_number,
            status: "paid",
          },
          paymentStatus: "duplicate_success",
        });
      }

      // Never downgrade a payment already confirmed as successful.
      if (currentPayment.status === "success") {
        await consumeInventory(
          client,
          String(currentPayment.order_id),
          reference
        );


        await client.query("COMMIT");

        return res.status(200).json({
          success: true,
          message: "Payment has already been verified.",
          order: {
            orderNumber: payment.order_number,
            status: "paid",
          },
        });
      }

      if (transactionStatus === "success") {
        await consumeInventory(
          client,
          String(currentPayment.order_id),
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
          [currentPayment.order_id, currentPayment.id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
          success: true,
          message: "Payment verified successfully.",
          order: {
            orderNumber: payment.order_number,
            status: "paid",
          },
        });
      }

      if (
          transactionStatus === "failed" ||
          transactionStatus === "abandoned"
        ) {
          const latestPayment = await client.query(
            `SELECT reference
            FROM payments
            WHERE order_id = $1
            ORDER BY created_at DESC, id DESC
            LIMIT 1`,
            [currentPayment.order_id]
          );

          // Only the latest payment attempt may release reservations.
          if (
            latestPayment.rows[0]?.reference === reference
          ) {
            await releaseInventory(
              client,
              String(currentPayment.order_id)
            );
          }
        }


      // Record Paystack's latest non-success status.
      await client.query(
        `UPDATE payments
         SET status = $1
         WHERE reference = $2`,
        [transactionStatus, reference]
      );

      await client.query("COMMIT");

      const messages: Record<string, string> = {
        pending: "Payment is still pending.",
        ongoing: "Payment is still being processed.",
        abandoned: "Payment was abandoned.",
        failed: "Payment was not successful.",
      };

      return res.status(200).json({
        success: false,
        message: messages[transactionStatus],
        paymentStatus: transactionStatus,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Payment verification failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment. Please try again.",
    });
  }
});

export default router;
