import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

type CustomerIdentity = {
  id: string;
  email: string;
  fullName: string;
};

type CustomerToken = jwt.JwtPayload & {
  customerId: string;
  sessionVersion: number;
};

declare global {
  namespace Express {
    interface Request {
      customer?: CustomerIdentity;
    }
  }
}

export const requireCustomer: RequestHandler = async (req, res, next) => {
  const cookieHeader = req.headers.cookie || "";
  const cookieToken = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("ecommexe_customer_session="))
    ?.slice("ecommexe_customer_session=".length);

  let token: string | null = null;

try {
  token = cookieToken ? decodeURIComponent(cookieToken) : null;
} catch {
  res.status(401).json({
    success: false,
    message: "Invalid authentication token.",
  });
  return;
}

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Customer authentication required.",
    });
    return;
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      success: false,
      message: "Authentication is not configured.",
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as CustomerToken;

    if (
      typeof decoded === "string" ||
      typeof decoded.customerId !== "string" ||
      !/^\d+$/.test(decoded.customerId) ||
      typeof decoded.sessionVersion !== "number" ||
      !Number.isInteger(decoded.sessionVersion)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT id, full_name, email, session_version
       FROM customers
       WHERE id = $1
         AND email_verified_at IS NOT NULL
       LIMIT 1`,
      [decoded.customerId]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: "Customer account is unavailable or unverified.",
      });
      return;
    }

    const customer = result.rows[0];
    const currentVersion = Number(customer.session_version);

    if (decoded.sessionVersion !== currentVersion) {
      res.status(401).json({
        success: false,
        message: "Your customer session has expired. Please sign in again.",
      });
      return;
    }

    req.customer = {
      id: String(customer.id),
      email: customer.email,
      fullName: customer.full_name,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
      return;
    }

    console.error("Customer authentication failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to authenticate customer.",
    });
  }
};