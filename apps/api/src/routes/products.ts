
import { Router } from "express";
import pool from "../config/database.js";

const router = Router();

// GET /api/products
// Supports pagination, category filtering and search.
router.get("/", async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim()
      : null;
  const category =
    typeof req.query.category === "string"
      ? req.query.category.trim()
      : null;

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger((page - 1) * limit) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid pagination parameters. Page must be positive and limit must be between 1 and 100.",
    });
  }

  if (
    (search !== null && search.length > 100) ||
    (category !== null && category.length > 100)
  ) {
    return res.status(400).json({
      success: false,
      message: "Search and category values must not exceed 100 characters.",
    });
  }

  const offset = (page - 1) * limit;

  try {
    const countResult = await pool.query(
      `
        SELECT COUNT(*)::integer AS total
        FROM products p
        INNER JOIN categories c ON c.id = p.category_id
        WHERE
          p.is_active = TRUE
          AND ($1::text IS NULL OR c.slug = $1)
          AND (
            $2::text IS NULL
            OR p.name ILIKE '%' || $2 || '%'
            OR p.description ILIKE '%' || $2 || '%'
            OR p.sku ILIKE '%' || $2 || '%'
          );
      `,
      [category || null, search || null]
    );

    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
        SELECT
          p.id,
          p.name,
          p.slug,
          p.description,
          p.price,
          p.old_price AS "oldPrice",
          p.image_url AS image,
          p.rating,
          p.review_count AS reviews,
          p.stock_quantity AS "stockQuantity",
          p.low_stock_threshold AS "lowStockThreshold",
          p.track_inventory AS "trackInventory",
          CASE
            WHEN p.track_inventory = FALSE THEN 'not-tracked'
            WHEN p.stock_quantity = 0 THEN 'out-of-stock'
            WHEN p.stock_quantity <= p.low_stock_threshold THEN 'low-stock'
            ELSE 'in-stock'
          END AS "stockStatus",
          c.name AS category,
          c.slug AS "categorySlug",
          CASE
            WHEN p.old_price IS NOT NULL AND p.old_price > p.price
            THEN ROUND(((p.old_price - p.price) / p.old_price) * 100)::TEXT || '%'
            ELSE NULL
          END AS discount
        FROM products p
        INNER JOIN categories c ON c.id = p.category_id
        WHERE
          p.is_active = TRUE
          AND ($1::text IS NULL OR c.slug = $1)
          AND (
            $2::text IS NULL
            OR p.name ILIKE '%' || $2 || '%'
            OR p.description ILIKE '%' || $2 || '%'
            OR p.sku ILIKE '%' || $2 || '%'
          )
        ORDER BY p.id ASC
        LIMIT $3 OFFSET $4;
      `,
      [category || null, search || null, limit, offset]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      products: result.rows,
    });
  } catch (error) {
    console.error("Failed to retrieve products:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve products.",
    });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
  }

  try {
    const result = await pool.query(
      `
        SELECT
          p.id,
          p.name,
          p.slug,
          p.description,
          p.price,
          p.old_price AS "oldPrice",
          p.image_url AS image,
          p.rating,
          p.review_count AS reviews,
          p.stock_quantity AS "stockQuantity",
          p.low_stock_threshold AS "lowStockThreshold",
          p.track_inventory AS "trackInventory",
          CASE
            WHEN p.track_inventory = FALSE THEN 'not-tracked'
            WHEN p.stock_quantity = 0 THEN 'out-of-stock'
            WHEN p.stock_quantity <= p.low_stock_threshold THEN 'low-stock'
            ELSE 'in-stock'
          END AS "stockStatus",
          c.name AS category,
          CASE
            WHEN p.old_price IS NOT NULL AND p.old_price > p.price
            THEN ROUND(((p.old_price - p.price) / p.old_price) * 100)::TEXT || '%'
            ELSE NULL
          END AS discount
        FROM products p
        INNER JOIN categories c ON c.id = p.category_id
        WHERE p.id = $1 AND p.is_active = TRUE
        LIMIT 1;
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to retrieve product:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve product.",
    });
  }
});

export default router;
