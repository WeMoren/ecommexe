import { Router } from "express";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

// Dashboard overview
router.get("/overview", requireAdmin, async (_req, res) => {
  try {
    const [
      products,
      categories,
      customers,
      orders,
      revenue,
      lowStock,
      recentOrders,
      lowStockProducts,
    ] = await Promise.all([
      pool.query(
        "SELECT COUNT(*)::int AS total FROM products WHERE is_active = TRUE"
      ),
      pool.query("SELECT COUNT(*)::int AS total FROM categories"),
      pool.query("SELECT COUNT(*)::int AS total FROM customers"),
      pool.query("SELECT COUNT(*)::int AS total FROM orders"),
      pool.query(
        "SELECT COALESCE(SUM(amount), 0)::numeric(14,2) AS total FROM payments WHERE status = 'success'"
      ),
      pool.query(
        "SELECT COUNT(*)::int AS total FROM products WHERE is_active = TRUE AND track_inventory = TRUE AND stock_quantity <= low_stock_threshold"
      ),
      pool.query(`
        SELECT
          o.id,
          o.order_number,
          o.total_amount,
          o.currency,
          o.status,
          o.created_at,
          c.full_name AS customer_name,
          c.email AS customer_email,
          COALESCE(p.status, 'unpaid') AS payment_status
        FROM orders o
        LEFT JOIN customers c ON c.id = o.customer_id
        LEFT JOIN LATERAL (
          SELECT status
          FROM payments
          WHERE order_id = o.id
          ORDER BY created_at DESC
          LIMIT 1
        ) p ON TRUE
        ORDER BY o.created_at DESC
        LIMIT 8
      `),
      pool.query(`
        SELECT
          id,
          name,
          sku,
          stock_quantity,
          low_stock_threshold
        FROM products
        WHERE is_active = TRUE
          AND track_inventory = TRUE
          AND stock_quantity <= low_stock_threshold
        ORDER BY stock_quantity ASC, name ASC
        LIMIT 8
      `),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          products: products.rows[0].total,
          categories: categories.rows[0].total,
          customers: customers.rows[0].total,
          orders: orders.rows[0].total,
          revenue: revenue.rows[0].total,
          lowStock: lowStock.rows[0].total,
        },
        recentOrders: recentOrders.rows,
        lowStockProducts: lowStockProducts.rows,
      },
    });
  } catch (error) {
    console.error("Admin overview failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard overview.",
    });
  }
});


// Payment transaction management
router.get("/payments", requireAdmin, async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status =
      typeof req.query.status === "string" ? req.query.status : "all";

    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(String(req.query.limit ?? "10"), 10) || 10)
    );

    const allowedStatuses = ["pending", "success", "failed"];

    if (status !== "all" && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    const values: (string | number)[] = [];
    const conditions: string[] = [];

    if (status !== "all") {
      values.push(status);
      conditions.push(`p.status = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(
        p.reference ILIKE $${values.length}
        OR o.order_number ILIKE $${values.length}
        OR c.full_name ILIKE $${values.length}
        OR c.email ILIKE $${values.length}
      )`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `
        SELECT COUNT(*)::int AS total
        FROM payments p
        JOIN orders o ON o.id = p.order_id
        JOIN customers c ON c.id = o.customer_id
        ${whereClause}
      `,
      values
    );

    const offset = (page - 1) * limit;

    const paymentsResult = await pool.query(
      `
        SELECT
          p.id,
          p.order_id,
          p.provider,
          p.reference,
          p.amount,
          p.currency,
          p.status,
          p.paid_at,
          p.created_at,
          o.order_number,
          o.status AS order_status,
          c.full_name AS customer_name,
          c.email AS customer_email,
          COALESCE(r.refund_count, 0)::int AS refund_count,
          COALESCE(r.refunded_amount, 0)::numeric(12,2) AS refunded_amount,
          r.latest_refund_status
        FROM payments p
        JOIN orders o ON o.id = p.order_id
        JOIN customers c ON c.id = o.customer_id
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*) FILTER (WHERE status = 'processed') AS refund_count,
            COALESCE(
              SUM(amount) FILTER (WHERE status = 'processed'),
              0
            ) AS refunded_amount,
            (
              SELECT status
              FROM refunds
              WHERE payment_id = p.id
              ORDER BY created_at DESC, id DESC
              LIMIT 1
            ) AS latest_refund_status
          FROM refunds
          WHERE payment_id = p.id
        ) r ON TRUE
        ${whereClause}
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
      `,
      [...values, limit, offset]
    );

    const summaryResult = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'success')::int AS successful,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
        COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
        COALESCE(
          SUM(amount) FILTER (WHERE status = 'success'),
          0
        )::numeric(14,2) AS successful_amount
      FROM payments
    `);

    return res.status(200).json({
      success: true,
      data: {
        payments: paymentsResult.rows,
        pagination: {
          page,
          limit,
          total: countResult.rows[0].total,
          totalPages: Math.ceil(countResult.rows[0].total / limit),
        },
        summary: summaryResult.rows[0],
      },
    });
  } catch (error) {
    console.error("Admin payments retrieval failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load payment transactions.",
    });
  }
});


export default router;
