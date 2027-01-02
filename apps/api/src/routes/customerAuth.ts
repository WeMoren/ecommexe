import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { requireCustomer } from "../middleware/requireCustomer.js";

const router = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

const COOKIE_NAME = "ecommexe_customer_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/customer",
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

  if (
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255 ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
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
      `SELECT
         id,
         full_name,
         email,
         phone,
         avatar_url,
         password_hash,
         session_version
       FROM customers
       WHERE LOWER(BTRIM(email)) = $1
         AND email_verified_at IS NOT NULL
       LIMIT 1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const customer = result.rows[0];

    if (
      !customer.password_hash ||
      !(await bcrypt.compare(password, customer.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        customerId: String(customer.id),
        sessionVersion: Number(customer.session_version),
      },
      secret,
      { expiresIn: "8h" }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION,
    });

    return res.status(200).json({
      success: true,
      message: "Customer login successful.",
      customer: {
        id: String(customer.id),
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        avatarUrl: customer.avatar_url,
      },
    });
  } catch (error) {
    console.error("Customer login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process customer login.",
    });
  }
});

router.get("/me", requireCustomer, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, phone, avatar_url
       FROM customers
       WHERE id = $1
         AND email_verified_at IS NOT NULL
       LIMIT 1`,
      [req.customer!.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Customer account is unavailable.",
      });
    }

    const customer = result.rows[0];

    return res.status(200).json({
      success: true,
      customer: {
        id: String(customer.id),
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        avatarUrl: customer.avatar_url,
      },
    });
  } catch (error) {
    console.error("Customer profile lookup failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve customer profile.",
    });
  }
});

router.post("/logout", requireCustomer, async (req, res) => {
  try {
    await pool.query(
      `UPDATE customers
       SET session_version = session_version + 1,
           updated_at = NOW()
       WHERE id = $1`,
      [req.customer!.id]
    );

    res.clearCookie(COOKIE_NAME, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Customer logged out successfully.",
    });
  } catch (error) {
    console.error("Customer logout failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process customer logout.",
    });
  }
});

export default router;