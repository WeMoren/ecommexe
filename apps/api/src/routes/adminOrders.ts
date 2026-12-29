
import { Router } from "express";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  updateOrderStatus,
  type NextFulfilmentStatus,
} from "../services/orderProcessing.js";
import {
  reserveRefund,
  processRefund,
} from "../services/refunds.js";

import { recordRefundReturn } from "../services/refundReturns.js";

const router = Router();

const ORDER_STATUSES = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
] as const;

const PAYMENT_STATUSES = ["pending", "success", "failed"] as const;

function isPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function isValidOrderId(value: string): boolean {
  if (!/^[1-9]\d*$/.test(value)) {
    return false;
  }

  const maxBigInt = "9223372036854775807";

  return (
    value.length < maxBigInt.length ||
    (value.length === maxBigInt.length && value <= maxBigInt)
  );
}

// List orders with search, filters and pagination.
router.get("/", requireAdmin, async (req, res) => {
  try {
    const pageValue = Number(req.query.page ?? 1);
    const limitValue = Number(req.query.limit ?? 20);

    const page = isPositiveInteger(pageValue) ? pageValue : 1;
    const limit = isPositiveInteger(limitValue)
      ? Math.min(limitValue, 100)
      : 20;

    const search = String(req.query.search ?? "").trim();
    const orderStatus = String(req.query.status ?? "all");
    const paymentStatus = String(req.query.paymentStatus ?? "all");

    if (
      orderStatus !== "all" &&
      !ORDER_STATUSES.includes(orderStatus as typeof ORDER_STATUSES[number])
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid order status filter.",
      });
      return;
    }

    if (
      paymentStatus !== "all" &&
      !PAYMENT_STATUSES.includes(paymentStatus as typeof PAYMENT_STATUSES[number])
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid payment status filter.",
      });
      return;
    }

    const conditions: string[] = [];
    const values: Array<string | number> = [];

    if (orderStatus !== "all") {
      values.push(orderStatus);
      conditions.push(`o.status = $${values.length}`);
    }

    if (paymentStatus !== "all") {
      values.push(paymentStatus);
      conditions.push(`
        EXISTS (
          SELECT 1
          FROM payments filtered_payment
          WHERE filtered_payment.order_id = o.id
            AND filtered_payment.status = $${values.length}
        )
      `);
    }

    if (search) {
      values.push(`%${search}%`);
      const searchParameter = `$${values.length}`;

      conditions.push(`(
        o.order_number ILIKE ${searchParameter}
        OR c.full_name ILIKE ${searchParameter}
        OR c.email ILIKE ${searchParameter}
        OR c.phone ILIKE ${searchParameter}
      )`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       ${whereClause}`,
      values
    );

    const listValues = [
      ...values,
      limit,
      (page - 1) * limit,
    ];

    const result = await pool.query(
      `SELECT
         o.id,
         o.order_number,
         o.total_amount,
         o.currency,
         o.status,
         o.inventory_reserved,
         o.created_at,
         o.updated_at,
         c.full_name AS customer_name,
         c.email AS customer_email,
         c.phone AS customer_phone,
         COALESCE(item_counts.item_count, 0)::int AS item_count,
         COALESCE(latest_payment.status, 'unpaid') AS payment_status,
         latest_payment.reference AS payment_reference,
         latest_payment.provider AS payment_provider,
         latest_payment.paid_at
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS item_count
         FROM order_items
         WHERE order_id = o.id
       ) item_counts ON TRUE
       LEFT JOIN LATERAL (
         SELECT status, reference, provider, paid_at
         FROM payments
         WHERE order_id = o.id
         ORDER BY created_at DESC, id DESC
         LIMIT 1
       ) latest_payment ON TRUE
       ${whereClause}
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $${listValues.length - 1}
       OFFSET $${listValues.length}`,
      listValues
    );

    const total = countResult.rows[0].total as number;

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin order list failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load orders.",
    });
  }
});

// Get a single order with its items, payment attempts and reservations.
router.get("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);

  if (!isValidOrderId(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid order ID.",
    });
    return;
  }

  try {
    const orderResult = await pool.query(
      `SELECT
         o.id,
         o.customer_id,
         o.order_number,
         o.total_amount,
         o.currency,
         o.status,
         o.delivery_address,
         o.delivery_instructions,
         o.inventory_reserved,
         o.paid_payment_id,
         o.created_at,
         o.updated_at,
         c.full_name AS customer_name,
         c.email AS customer_email,
         c.phone AS customer_phone
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE o.id = $1`,
      [id]
    );

    if (orderResult.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    const [
      itemsResult,
      paymentsResult,
      reservationsResult,
      statusHistoryResult,
      refundResult,
    ] = await Promise.all([
      pool.query(
        `SELECT
           id,
           product_id,
           product_name,
           quantity,
           unit_price,
           subtotal
         FROM order_items
         WHERE order_id = $1
         ORDER BY id ASC`,
        [id]
      ),
      pool.query(
        `SELECT
           id,
           provider,
           reference,
           amount,
           currency,
           status,
           paid_at,
           created_at,
           authorization_url
         FROM payments
         WHERE order_id = $1
         ORDER BY created_at DESC, id DESC`,
        [id]
      ),
      pool.query(
        `SELECT
           id,
           product_id,
           quantity,
           status,
           expires_at,
           created_at,
           updated_at
         FROM inventory_reservations
         WHERE order_id = $1
         ORDER BY id ASC`,
        [id]
      ),
      pool.query(
        `SELECT
           h.id,
           h.previous_status,
           h.new_status,
           h.note,
           h.created_at,
           a.full_name AS admin_name,
           a.email AS admin_email
         FROM order_status_history h
         JOIN admin_users a ON a.id = h.changed_by
         WHERE h.order_id = $1
         ORDER BY h.created_at ASC, h.id ASC`,
        [id]
      ),

            pool.query(
        `SELECT
           r.id,
           r.payment_id,
           r.amount,
           r.currency,
           r.reference,
           r.status,
           r.reason,
           r.requested_by,
           r.created_at,
           r.updated_at,
           r.processed_at,
           p.reference AS payment_reference,
           a.full_name AS requested_by_name,
           COALESCE((
             SELECT jsonb_agg(
               jsonb_build_object(
                 'order_item_id', ri.order_item_id,
                 'product_name', oi.product_name,
                 'quantity_returned', ri.quantity_returned,
                 'quantity_to_restock', ri.quantity_to_restock,
                 'restocked_at', ri.restocked_at
               )
             )
             FROM refund_items ri
             JOIN order_items oi ON oi.id = ri.order_item_id
             WHERE ri.refund_id = r.id
           ), '[]'::jsonb) AS items,
           COALESCE((
             SELECT jsonb_agg(
               jsonb_build_object(
                 'previous_status', h.previous_status,
                 'new_status', h.new_status,
                 'source', h.source,
                 'note', h.note,
                 'created_at', h.created_at
               )
               ORDER BY h.created_at ASC
             )
             FROM refund_status_history h
             WHERE h.refund_id = r.id
           ), '[]'::jsonb) AS status_history
         FROM refunds r
         JOIN payments p ON p.id = r.payment_id
         LEFT JOIN admin_users a ON a.id = r.requested_by
         WHERE p.order_id = $1
         ORDER BY r.created_at DESC, r.id DESC`,
        [id]
      ),
    ]);

    

    res.status(200).json({
      success: true,
      data: {
        ...orderResult.rows[0],
        items: itemsResult.rows,
        payments: paymentsResult.rows,
        inventoryReservations: reservationsResult.rows,
        statusHistory: statusHistoryResult.rows,
        refunds: refundResult.rows,
      },
    });
  } catch (error) {
    console.error("Admin order detail failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load order details.",
    });
  }
});

// Advance an order through its fulfilment lifecycle.
router.patch("/:id/status", requireAdmin, async (req, res) => {
  const id = String(req.params.id);

  if (!isValidOrderId(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid order ID.",
    });
    return;
  }

  const { status, note } = req.body ?? {};

  const validStatuses = ["processing", "shipped", "delivered"];

  if (
    typeof status !== "string" ||
    !validStatuses.includes(status)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid fulfilment status.",
    });
    return;
  }

  if (
    note !== undefined &&
    (typeof note !== "string" || note.length > 500)
  ) {
    res.status(400).json({
      success: false,
      message: "Note must be a string of 500 characters or fewer.",
    });
    return;
  }

  if (!req.admin?.id) {
    res.status(401).json({
      success: false,
      message: "Admin authentication required.",
    });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const history = await updateOrderStatus(
      client,
      id,
      status as NextFulfilmentStatus,
      req.admin.id,
      note
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      message: `Order successfully updated to ${status}.`,
      data: {
        history,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    const message =
      error instanceof Error ? error.message : "";

    if (message.startsWith("ORDER_NOT_FOUND:")) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    if (
      message.startsWith("ORDER_STATUS_NOT_PROCESSABLE:") ||
      message.startsWith("INVALID_ORDER_TRANSITION:")
    ) {
      res.status(409).json({
        success: false,
        message:
          "This order cannot move to the requested status. Check its current status.",
      });
      return;
    }

    console.error("Admin order status update failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update order status.",
    });
  } finally {
    client.release();
  }
});

// Create and process an admin-initiated refund.
router.post("/:id/refunds", requireAdmin, async (req, res) => {
  const orderId = String(req.params.id);

  if (!isValidOrderId(orderId)) {
    res.status(400).json({
      success: false,
      message: "Invalid order ID.",
    });
    return;
  }

  if (!req.admin?.id) {
    res.status(401).json({
      success: false,
      message: "Admin authentication required.",
    });
    return;
  }

  const idempotencyKey = req.get("Idempotency-Key");
  const { paymentId, amount, reason } = req.body ?? {};

  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim() ||
    idempotencyKey.length > 100
  ) {
    res.status(400).json({
      success: false,
      message: "A valid Idempotency-Key header is required.",
    });
    return;
  }

  if (
    typeof paymentId !== "string" ||
    !paymentId.trim() ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.length > 2000
  ) {
    res.status(400).json({
      success: false,
      message: "Valid payment ID, refund amount and reason are required.",
    });
    return;
  }

  try {
    const reservedRefund = await reserveRefund({
      orderId,
      paymentId,
      amount,
      reason: reason.trim(),
      idempotencyKey: idempotencyKey.trim(),
      requestedBy: req.admin.id,
    });

    const refund =
      reservedRefund.status === "pending" ||
      reservedRefund.status === "needs-attention"
        ? await processRefund(reservedRefund.id)
        : reservedRefund;

    res.status(202).json({
      success: true,
      message: "Refund request accepted.",
      data: { refund },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message === "INVALID_REFUND_INPUT") {
      res.status(400).json({
        success: false,
        message: "Invalid refund details.",
      });
      return;
    }

    if (
      message.includes("NOT_FOUND") ||
      message.includes("NOT_PAYABLE")
    ) {
      res.status(404).json({
        success: false,
        message: "The payment or order could not be found.",
      });
      return;
    }

    if (
      message.includes("CONFLICT") ||
      message.includes("EXCEEDS") ||
      message.includes("ALREADY")
    ) {
      res.status(409).json({
        success: false,
        message: "The refund conflicts with the current payment or refund state.",
      });
      return;
    }

    console.error("Admin refund request failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to process the refund request.",
    });
  }
});


// Record physically returned items and restock approved quantities.
router.post("/:id/refunds/:refundId/returns", requireAdmin, async (req, res) => {
  const orderId = String(req.params.id);
  const refundId = String(req.params.refundId);

  if (!isValidOrderId(orderId) || !/^\d+$/.test(refundId)) {
    res.status(400).json({
      success: false,
      message: "Invalid order or refund ID.",
    });
    return;
  }

  if (!req.admin?.id) {
    res.status(401).json({
      success: false,
      message: "Admin authentication required.",
    });
    return;
  }

  const items = req.body?.items;

  if (!Array.isArray(items)) {
    res.status(400).json({
      success: false,
      message: "Return items are required.",
    });
    return;
  }

  try {
    await recordRefundReturn({
      orderId,
      refundId,
      adminId: req.admin.id,
      items,
    });

    res.status(200).json({
      success: true,
      message: "Returned items recorded and approved stock restored.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    const conflicts = [
      "REFUND_NOT_PROCESSED",
      "REFUND_NOT_PRIMARY_PAYMENT",
      "INVENTORY_NOT_CONSUMED",
      "RETURN_QUANTITY_EXCEEDED",
      "RETURN_ALREADY_RECORDED",
      "PRODUCT_INVENTORY_NOT_TRACKED",
    ];

    if (message === "INVALID_RETURN_INPUT") {
      res.status(400).json({
        success: false,
        message: "Invalid return quantities or items.",
      });
      return;
    }

    if (
      message.includes("NOT_FOUND") ||
      message === "RETURN_PRODUCT_NOT_FOUND"
    ) {
      res.status(404).json({
        success: false,
        message: "Refund, order item or product not found.",
      });
      return;
    }

    if (conflicts.includes(message)) {
      res.status(409).json({
        success: false,
        message: "The return conflicts with the current refund or inventory state.",
      });
      return;
    }

    console.error("Admin refund return failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to record returned items.",
    });
  }
});

export default router;
