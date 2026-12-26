
import { Router } from "express";
import type { PoolClient } from "pg";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

type ProductInput = Record<string, unknown>;

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }

  return undefined;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isPositiveInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0
  );
}

function isNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0
  );
}

function isNonNegativeNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function parseNonNegativeNumber(value: unknown): number | null {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return null;
  }

  const parsed = Number(value);

  return isNonNegativeNumber(parsed) ? parsed : null;
}

async function rollbackSafely(client: PoolClient): Promise<void> {
  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Database rollback failed:", error);
  }
}

// List products, including inactive products.
router.get("/products", requireAdmin, async (req, res) => {
  try {
    const pageValue = Number(req.query.page ?? 1);
    const limitValue = Number(req.query.limit ?? 20);

    const page =
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1;

    const limit =
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 20;

    const search = String(req.query.search ?? "").trim();
    const status = String(req.query.status ?? "all");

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

      conditions.push(
        `(p.name ILIKE $${values.length}
          OR p.sku ILIKE $${values.length}
          OR p.description ILIKE $${values.length})`
      );
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM products p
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
         c.slug AS category_slug,
         p.sku,
         p.name,
         p.slug,
         p.description,
         p.price,
         p.old_price,
         p.image_url,
         p.rating,
         p.review_count,
         p.is_active,
         p.stock_quantity,
         p.low_stock_threshold,
         p.track_inventory,
         p.created_at,
         p.updated_at
       FROM products p
       INNER JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY p.created_at DESC, p.id DESC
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
    console.error("Admin product list failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load products.",
    });
  }
});

// Create product. Initial stock is recorded as an inventory correction.
router.post("/products", requireAdmin, async (req, res) => {
  const body = (req.body ?? {}) as ProductInput;

  const name =
    typeof body.name === "string" ? body.name.trim() : "";

  const sku =
    typeof body.sku === "string" ? body.sku.trim() : "";

  const slug =
    typeof body.slug === "string" && body.slug.trim()
      ? slugify(body.slug)
      : slugify(name);

  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  const imageUrl =
    typeof body.image_url === "string"
      ? body.image_url.trim()
      : "";

  const categoryId = Number(body.category_id);
  const price = Number(body.price);

  const oldPrice =
    body.old_price === null ||
    body.old_price === undefined ||
    body.old_price === ""
      ? null
      : Number(body.old_price);

  const stockQuantity =
    body.stock_quantity === undefined
      ? 0
      : Number(body.stock_quantity);

  const lowStockThreshold =
    body.low_stock_threshold === undefined
      ? 5
      : Number(body.low_stock_threshold);

  const trackInventory =
    body.track_inventory === undefined
      ? true
      : body.track_inventory;

  if (
    !name ||
    name.length > 200 ||
    !sku ||
    sku.length > 100 ||
    !slug ||
    slug.length > 220 ||
    !imageUrl ||
    !isPositiveInteger(categoryId) ||
    !isNonNegativeNumber(price) ||
    (oldPrice !== null && !isNonNegativeNumber(oldPrice)) ||
    !isNonNegativeInteger(stockQuantity) ||
    !isNonNegativeInteger(lowStockThreshold) ||
    typeof trackInventory !== "boolean" ||
    (!trackInventory && stockQuantity > 0)
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide valid product details.",
    });
    return;
  }

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO products (
         category_id,
         sku,
         name,
         slug,
         description,
         price,
         old_price,
         image_url,
         stock_quantity,
         low_stock_threshold,
         track_inventory
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING
         id,
         category_id,
         sku,
         name,
         slug,
         description,
         price,
         old_price,
         image_url,
         is_active,
         stock_quantity,
         low_stock_threshold,
         track_inventory,
         created_at,
         updated_at`,
      [
        categoryId,
        sku,
        name,
        slug,
        description,
        price,
        oldPrice,
        imageUrl,
        stockQuantity,
        lowStockThreshold,
        trackInventory,
      ]
    );

    const product = result.rows[0];

    if (stockQuantity > 0) {
      await client.query(
        `INSERT INTO inventory_movements (
           product_id,
           movement_type,
           quantity_change,
           previous_stock,
           new_stock,
           reason,
           reference
         )
         VALUES ($1, 'correction', $2, 0, $2, $3, $4)`,
        [
          product.id,
          stockQuantity,
          "Initial stock recorded when product was created.",
          `PRODUCT-${product.id}`,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      data: product,
      message: "Product created successfully.",
    });
  } catch (error) {
    if (client) {
      await rollbackSafely(client);
    }

    if (getErrorCode(error) === "23505") {
      res.status(409).json({
        success: false,
        message: "A product with this SKU or slug already exists.",
      });
      return;
    }

    if (getErrorCode(error) === "23503") {
      res.status(400).json({
        success: false,
        message: "The selected category does not exist.",
      });
      return;
    }

    console.error("Admin product creation failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create product.",
    });
  } finally {
    client?.release();
  }
});

// Update product details. Stock quantity is deliberately excluded.
router.put("/products/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
    return;
  }

  const body = (req.body ?? {}) as ProductInput;

  const fields: Array<{
    column: string;
    value: unknown;
    valid: boolean;
  }> = [];

  if ("category_id" in body) {
    const value = Number(body.category_id);

    fields.push({
      column: "category_id",
      value,
      valid: isPositiveInteger(value),
    });
  }

  for (
    const key of [
      "sku",
      "name",
      "slug",
      "description",
      "image_url",
    ] as const
  ) {
    if (key in body) {
      const value =
        typeof body[key] === "string"
          ? body[key].trim()
          : "";

      const maxLength =
        key === "sku"
          ? 100
          : key === "name"
            ? 200
            : key === "slug"
              ? 220
              : undefined;

      const normalized =
        key === "slug" ? slugify(value) : value;

      fields.push({
        column: key,
        value: normalized,
        valid:
          (key === "description" || Boolean(normalized)) &&
          (maxLength === undefined || normalized.length <= maxLength),
      });
    }
  }

  for (
    const key of [
      "price",
      "old_price",
      "low_stock_threshold",
    ] as const
  ) {
    if (key in body) {
      const clearingOldPrice =
        key === "old_price" &&
        (body[key] === null || body[key] === "");

      const value = clearingOldPrice
        ? null
        : parseNonNegativeNumber(body[key]);

      const valid =
        key === "low_stock_threshold"
          ? isNonNegativeInteger(value)
          : value !== null || clearingOldPrice;

      fields.push({
        column: key,
        value,
        valid,
      });
    }
  }

  if ("track_inventory" in body) {
    fields.push({
      column: "track_inventory",
      value: body.track_inventory,
      valid: typeof body.track_inventory === "boolean",
    });
  }

  if (fields.length === 0) {
    res.status(400).json({
      success: false,
      message: "No editable product fields were provided.",
    });
    return;
  }

  if (fields.some((field) => !field.valid)) {
    res.status(400).json({
      success: false,
      message: "One or more product fields are invalid.",
    });
    return;
  }

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Lock the product row to coordinate with checkout reservations.
    const productResult = await client.query<{
      track_inventory: boolean;
    }>(
      `SELECT track_inventory
       FROM products
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");

      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    const trackingField = fields.find(
      (field) => field.column === "track_inventory"
    );

    const currentTracking =
      productResult.rows[0].track_inventory;

    // Tracking changes must not invalidate existing order history.
    if (
      trackingField &&
      trackingField.value !== currentTracking
    ) {
      const historyResult = await client.query<{
        has_inventory_history: boolean;
      }>(
        `SELECT
           EXISTS (
             SELECT 1
             FROM inventory_reservations
             WHERE product_id = $1
           )
           OR EXISTS (
             SELECT 1
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             WHERE oi.product_id = $1::text
               AND o.inventory_reserved = TRUE
           ) AS has_inventory_history`,
        [id]
      );

      if (historyResult.rows[0].has_inventory_history) {
        await client.query("ROLLBACK");

        res.status(409).json({
          success: false,
          message:
            "Inventory tracking cannot be changed because this product has existing inventory or order history.",
        });
        return;
      }
    }

    const values = fields.map((field) => field.value);

    const assignments = fields.map(
      (field, index) => `${field.column} = $${index + 1}`
    );

    values.push(id);

    const result = await client.query(
      `UPDATE products
       SET ${assignments.join(", ")},
           updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING
         id,
         category_id,
         sku,
         name,
         slug,
         description,
         price,
         old_price,
         image_url,
         is_active,
         stock_quantity,
         low_stock_threshold,
         track_inventory,
         created_at,
         updated_at`,
      values
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      data: result.rows[0],
      message: "Product updated successfully.",
    });
  } catch (error) {
    if (client) {
      await rollbackSafely(client);
    }

    if (getErrorCode(error) === "23505") {
      res.status(409).json({
        success: false,
        message: "A product with this SKU or slug already exists.",
      });
      return;
    }

    if (getErrorCode(error) === "23503") {
      res.status(400).json({
        success: false,
        message: "The selected category does not exist.",
      });
      return;
    }

    console.error("Admin product update failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update product.",
    });
  } finally {
    client?.release();
  }
});

// Soft-delete: preserve orders and inventory history.
router.delete("/products/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE products
       SET is_active = FALSE,
           updated_at = NOW()
       WHERE id = $1
         AND is_active = TRUE
       RETURNING id, name, is_active`,
      [id]
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Active product not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.rows[0],
      message: "Product deactivated successfully.",
    });
  } catch (error) {
    console.error("Admin product deactivation failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to deactivate product.",
    });
  }
});

export default router;
