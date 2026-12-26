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

export default router;
