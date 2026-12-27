import { Router } from "express";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

type CategoryInput = Record<string, unknown>;

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }
  return undefined;
}

function slugify(value: string): string {
  return value.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value > 0;
}

// List categories with product counts.
router.get("/", requireAdmin, async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.name, c.slug, c.description, c.created_at,
             COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name ASC, c.id ASC
    `);

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Admin category list failed:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load categories.",
    });
  }
});

// Create category.
router.post("/", requireAdmin, async (req, res) => {
  const body = (req.body ?? {}) as CategoryInput;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const slug = typeof body.slug === "string" && body.slug.trim()
    ? slugify(body.slug)
    : slugify(name);
  const description = typeof body.description === "string"
    ? body.description.trim()
    : "";

  if (!name || name.length > 100 || !slug || slug.length > 120) {
    res.status(400).json({
      success: false,
      message: "Please provide a valid category name and slug.",
    });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ($1, $2, $3)
       RETURNING id, name, slug, description, created_at`,
      [name, slug, description || null]
    );

    res.status(201).json({
      success: true,
      data: { ...result.rows[0], product_count: 0 },
      message: "Category created successfully.",
    });
  } catch (error) {
    if (getErrorCode(error) === "23505") {
      res.status(409).json({
        success: false,
        message: "A category with this name or slug already exists.",
      });
      return;
    }

    console.error("Admin category creation failed:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
});

// Update category.
router.put("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
    return;
  }

  const body = (req.body ?? {}) as CategoryInput;
  const hasName = "name" in body;
  const hasSlug = "slug" in body;
  const hasDescription = "description" in body;

  if (!hasName && !hasSlug && !hasDescription) {
    res.status(400).json({
      success: false,
      message: "Provide at least one category field to update.",
    });
    return;
  }

  const name = hasName
    ? typeof body.name === "string" ? body.name.trim() : ""
    : undefined;

  const slug = hasSlug
    ? typeof body.slug === "string" ? slugify(body.slug) : ""
    : undefined;

  const description = hasDescription
    ? typeof body.description === "string"
      ? body.description.trim()
      : body.description === null ? null : undefined
    : undefined;

  if (
    (hasName && (!name || name.length > 100)) ||
    (hasSlug && (!slug || slug.length > 120)) ||
    (hasDescription && description === undefined)
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide valid category details.",
    });
    return;
  }

  try {
    const existing = await pool.query(
      `SELECT id, name, slug, description
       FROM categories WHERE id = $1`,
      [id]
    );

    if (existing.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Category not found.",
      });
      return;
    }

    const current = existing.rows[0];
    const nextName = name ?? current.name;
    const nextSlug = slug ?? (hasName ? slugify(nextName) : current.slug);
    const nextDescription = hasDescription
      ? description
      : current.description;

    if (!nextSlug || nextSlug.length > 120) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid category slug.",
      });
      return;
    }

    const result = await pool.query(
      `UPDATE categories
       SET name = $1, slug = $2, description = $3
       WHERE id = $4
       RETURNING id, name, slug, description, created_at`,
      [nextName, nextSlug, nextDescription, id]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS product_count
       FROM products WHERE category_id = $1`,
      [id]
    );

    res.status(200).json({
      success: true,
      data: {
        ...result.rows[0],
        product_count: countResult.rows[0].product_count,
      },
      message: "Category updated successfully.",
    });
  } catch (error) {
    if (getErrorCode(error) === "23505") {
      res.status(409).json({
        success: false,
        message: "A category with this name or slug already exists.",
      });
      return;
    }

    console.error("Admin category update failed:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
});

// Delete only categories that have no products assigned.
router.delete("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid category ID.",
    });
    return;
  }

  try {
    const result = await pool.query(
      `DELETE FROM categories c
       WHERE c.id = $1
         AND NOT EXISTS (
           SELECT 1 FROM products p WHERE p.category_id = c.id
         )
       RETURNING c.id`,
      [id]
    );

    if (result.rowCount === 0) {
      const existing = await pool.query(
        "SELECT id FROM categories WHERE id = $1",
        [id]
      );

      if (existing.rowCount === 0) {
        res.status(404).json({
          success: false,
          message: "Category not found.",
        });
        return;
      }

      res.status(409).json({
        success: false,
        message: "This category contains products. Reassign those products before deleting it.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    if (getErrorCode(error) === "23503") {
      res.status(409).json({
        success: false,
        message: "This category is assigned to products and cannot be deleted.",
      });
      return;
    }

    console.error("Admin category deletion failed:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
});

export default router;
