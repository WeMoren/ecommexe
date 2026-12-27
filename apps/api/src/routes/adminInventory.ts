
import { Router } from "express";
import type { PoolClient } from "pg";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

const MOVEMENT_TYPES = [
  "restock",
  "return",
  "damage",
  "correction",
] as const;

type MovementType = (typeof MOVEMENT_TYPES)[number];

function isPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function isNonZeroInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value !== 0;
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }

  return undefined;
}

async function rollbackSafely(client: PoolClient): Promise<void> {
  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Inventory transaction rollback failed:", error);
  }
}

function pagination(query: {
  page?: unknown;
  limit?: unknown;
}) {
  const pageValue = Number(query.page ?? 1);
  const limitValue = Number(query.limit ?? 20);

  return {
    page:
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1,
    limit:
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 20,
  };
}

// Inventory dashboard statistics.
router.get("/summary", requireAdmin, async (_req, res) => {
  try {
    const result = await pool.query(`
      WITH reservation_totals AS (
        SELECT
          product_id,
          SUM(quantity)::integer AS reserved
        FROM inventory_reservations
        WHERE status = 'reserved'
        GROUP BY product_id
      )
      SELECT
        COUNT(*)::integer AS tracked_products,

        COALESCE(
          SUM(p.stock_quantity),
          0
        )::integer AS total_physical_stock,

        COALESCE(
          SUM(COALESCE(r.reserved, 0)),
          0
        )::integer AS total_reserved_stock,

        COALESCE(
          SUM(p.stock_quantity - COALESCE(r.reserved, 0)),
          0
        )::integer AS total_available_stock,

        COUNT(*) FILTER (
          WHERE p.stock_quantity - COALESCE(r.reserved, 0) = 0
        )::integer AS out_of_stock_products,

        COUNT(*) FILTER (
          WHERE p.stock_quantity - COALESCE(r.reserved, 0) > 0
            AND p.stock_quantity - COALESCE(r.reserved, 0)
                <= p.low_stock_threshold
        )::integer AS low_stock_products,

        COUNT(*) FILTER (
          WHERE p.stock_quantity - COALESCE(r.reserved, 0)
                > p.low_stock_threshold
        )::integer AS healthy_stock_products

      FROM products p
      LEFT JOIN reservation_totals r ON r.product_id = p.id
      WHERE p.is_active = TRUE
        AND p.track_inventory = TRUE
    `);

    const untrackedResult = await pool.query(`
      SELECT COUNT(*)::integer AS total
      FROM products
      WHERE is_active = TRUE
        AND track_inventory = FALSE
    `);

    res.status(200).json({
      success: true,
      data: {
        ...result.rows[0],
        untracked_products: untrackedResult.rows[0].total,
      },
    });
  } catch (error) {
    console.error("Admin inventory summary failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load inventory summary.",
    });
  }
});

// List inventory products with search, filters and pagination.
router.get("/", requireAdmin, async (req, res) => {
  try {
    const { page, limit } = pagination(req.query);

    const search = String(req.query.search ?? "").trim();
    const status = String(req.query.status ?? "active");
    const stockStatus = String(req.query.stockStatus ?? "all");

    const categoryId =
      req.query.categoryId === undefined
        ? undefined
        : Number(req.query.categoryId);

    if (!["all", "active", "inactive"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid product status filter.",
      });
      return;
    }

    if (
      !["all", "low", "out", "healthy", "untracked"].includes(
        stockStatus
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid stock status filter.",
      });
      return;
    }

    if (
      categoryId !== undefined &&
      !isPositiveInteger(categoryId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid category filter.",
      });
      return;
    }

    const conditions: string[] = [];
    const values: Array<string | number | boolean> = [];

    if (status !== "all") {
      values.push(status === "active");
      conditions.push(`p.is_active = $${values.length}`);
    }

    if (categoryId !== undefined) {
      values.push(categoryId);
      conditions.push(`p.category_id = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`
        (
          p.name ILIKE $${values.length}
          OR p.sku ILIKE $${values.length}
        )
      `);
    }

    if (stockStatus === "untracked") {
      conditions.push("p.track_inventory = FALSE");
    } else if (stockStatus !== "all") {
      conditions.push("p.track_inventory = TRUE");

      if (stockStatus === "out") {
        conditions.push(
          "p.stock_quantity - COALESCE(r.reserved, 0) = 0"
        );
      }

      if (stockStatus === "low") {
        conditions.push(`
          p.stock_quantity - COALESCE(r.reserved, 0) > 0
          AND p.stock_quantity - COALESCE(r.reserved, 0)
              <= p.low_stock_threshold
        `);
      }

      if (stockStatus === "healthy") {
        conditions.push(`
          p.stock_quantity - COALESCE(r.reserved, 0)
              > p.low_stock_threshold
        `);
      }
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const fromClause = `
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      LEFT JOIN (
        SELECT
          product_id,
          SUM(quantity)::integer AS reserved
        FROM inventory_reservations
        WHERE status = 'reserved'
        GROUP BY product_id
      ) r ON r.product_id = p.id
    `;

    const countResult = await pool.query(
      `SELECT COUNT(*)::integer AS total
       ${fromClause}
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
         p.id,
         p.category_id,
         c.name AS category_name,
         p.sku,
         p.name,
         p.image_url,
         p.price,
         p.is_active,
         p.track_inventory,
         p.stock_quantity AS physical_stock,
         p.low_stock_threshold,
         COALESCE(r.reserved, 0)::integer AS reserved_stock,
         CASE
           WHEN p.track_inventory = TRUE
           THEN p.stock_quantity - COALESCE(r.reserved, 0)
           ELSE NULL
         END AS available_stock,
         CASE
           WHEN p.track_inventory = FALSE THEN 'untracked'
           WHEN p.stock_quantity - COALESCE(r.reserved, 0) = 0
             THEN 'out'
           WHEN p.stock_quantity - COALESCE(r.reserved, 0)
                <= p.low_stock_threshold
             THEN 'low'
           ELSE 'healthy'
         END AS stock_status
       ${fromClause}
       ${whereClause}
       ORDER BY
         CASE
           WHEN p.track_inventory = TRUE
           THEN p.stock_quantity - COALESCE(r.reserved, 0)
           ELSE NULL
         END ASC NULLS LAST,
         p.name ASC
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
    console.error("Admin inventory list failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load inventory products.",
    });
  }
});

// Record a manual stock adjustment.
router.post("/:id/adjustments", requireAdmin, async (req, res) => {
  const productId = Number(req.params.id);

  if (!isPositiveInteger(productId)) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
    return;
  }

  const body = req.body ?? {};

  const movementType = body.movementType as MovementType;
  const quantityChange = Number(body.quantityChange);
  const reason =
    typeof body.reason === "string" ? body.reason.trim() : "";
  const reference =
    typeof body.reference === "string"
      ? body.reference.trim()
      : null;

  if (
    !MOVEMENT_TYPES.includes(movementType) ||
    !isNonZeroInteger(quantityChange) ||
    !reason ||
    reason.length > 500 ||
    (reference !== null && reference.length > 100)
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide valid stock adjustment details.",
    });
    return;
  }

  if (
    (movementType === "restock" || movementType === "return") &&
    quantityChange < 0
  ) {
    res.status(400).json({
      success: false,
      message: "Restocks and returns must increase stock.",
    });
    return;
  }

  if (movementType === "damage" && quantityChange > 0) {
    res.status(400).json({
      success: false,
      message: "Damage adjustments must decrease stock.",
    });
    return;
  }

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Coordinate with checkout reservations and other adjustments.
    const productResult = await client.query<{
      id: string;
      name: string;
      sku: string;
      stock_quantity: number;
      track_inventory: boolean;
    }>(
      `SELECT
         id,
         name,
         sku,
         stock_quantity,
         track_inventory
       FROM products
       WHERE id = $1
       FOR UPDATE`,
      [productId]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");

      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    const product = productResult.rows[0];

    if (!product.track_inventory) {
      await client.query("ROLLBACK");

      res.status(409).json({
        success: false,
        message: "Inventory tracking is disabled for this product.",
      });
      return;
    }

    const reservationResult = await client.query<{
      reserved: number;
    }>(
      `SELECT COALESCE(SUM(quantity), 0)::integer AS reserved
       FROM inventory_reservations
       WHERE product_id = $1
         AND status = 'reserved'`,
      [productId]
    );

    const reservedStock = reservationResult.rows[0].reserved;
    const previousStock = product.stock_quantity;
    const newStock = previousStock + quantityChange;

    if (newStock < 0) {
      await client.query("ROLLBACK");

      res.status(400).json({
        success: false,
        message: "This adjustment would make physical stock negative.",
      });
      return;
    }

    if (newStock < reservedStock) {
      await client.query("ROLLBACK");

      res.status(409).json({
        success: false,
        message:
          `This adjustment would leave ${newStock} units in stock, ` +
          `but ${reservedStock} units are reserved for pending orders.`,
        data: {
          physicalStock: previousStock,
          reservedStock,
          minimumAllowedStock: reservedStock,
        },
      });
      return;
    }

    await client.query(
      `UPDATE products
       SET stock_quantity = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [newStock, productId]
    );

    const movementResult = await client.query(
      `INSERT INTO inventory_movements (
         product_id,
         movement_type,
         quantity_change,
         previous_stock,
         new_stock,
         reason,
         reference
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        productId,
        movementType,
        quantityChange,
        previousStock,
        newStock,
        reason,
        reference || null,
      ]
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      data: {
        product: {
          id: product.id,
          name: product.name,
          sku: product.sku,
          physicalStock: newStock,
          reservedStock,
          availableStock: newStock - reservedStock,
        },
        movement: movementResult.rows[0],
      },
      message: "Inventory adjustment recorded successfully.",
    });
  } catch (error) {
    if (client) {
      await rollbackSafely(client);
    }

    console.error("Admin inventory adjustment failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to record inventory adjustment.",
    });
  } finally {
    client?.release();
  }
});

// Paginated inventory movement history.
router.get("/movements", requireAdmin, async (req, res) => {
  try {
    const { page, limit } = pagination(req.query);

    const productId =
      req.query.productId === undefined
        ? undefined
        : Number(req.query.productId);

    const movementType =
      req.query.type === undefined
        ? undefined
        : String(req.query.type);

    if (
      productId !== undefined &&
      !isPositiveInteger(productId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID filter.",
      });
      return;
    }

    if (
      movementType !== undefined &&
      ![
        "restock",
        "sale",
        "return",
        "damage",
        "correction",
      ].includes(movementType)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid movement type filter.",
      });
      return;
    }

    const conditions: string[] = [];
    const values: Array<string | number> = [];

    if (productId !== undefined) {
      values.push(productId);
      conditions.push(`m.product_id = $${values.length}`);
    }

    if (movementType !== undefined) {
      values.push(movementType);
      conditions.push(`m.movement_type = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::integer AS total
       FROM inventory_movements m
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
         m.id,
         m.product_id,
         p.name AS product_name,
         p.sku,
         m.movement_type,
         m.quantity_change,
         m.previous_stock,
         m.new_stock,
         m.reason,
         m.reference,
         m.created_at
       FROM inventory_movements m
       INNER JOIN products p ON p.id = m.product_id
       ${whereClause}
       ORDER BY m.created_at DESC, m.id DESC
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
    console.error("Admin inventory movements failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load inventory movement history.",
    });
  }
});

export default router;
