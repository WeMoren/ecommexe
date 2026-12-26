import { Router } from "express";
import pool from "../config/database.js";

const router = Router();

// GET /api/categories
router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        slug,
        description
      FROM categories
      ORDER BY name ASC;
    `);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Failed to retrieve categories:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve categories.",
    });
  }
});

export default router;
