import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
const COOKIE_NAME = "ecommexe_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/admin",
};

router.post("/login", async (req, res) => {
const body = req.body ?? {};

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password =
    typeof body.password === "string"
      ? body.password
      : "";

  if (!email || !password || email.length > 255 || password.length > 128) {
    return res.status(400).json({
      success: false,
      message: "A valid email and password are required.",
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, role
       FROM admin_users
       WHERE email = $1 AND is_active = TRUE
       LIMIT 1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const admin = result.rows[0];
    const passwordMatches = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { adminId: String(admin.id) },
      secret,
      { expiresIn: "8h" }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION,
    });

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process admin login.",
    });
  }
});

router.get("/me", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role
       FROM admin_users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [req.admin!.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account is unavailable.",
      });
    }

    const admin = result.rows[0];

    return res.status(200).json({
      success: true,
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin profile lookup failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve admin profile.",
    });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Admin logged out successfully.",
  });
});

export default router;
