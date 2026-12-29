import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

type AdminRole = "admin" | "super_admin";

type AdminIdentity = {
  id: string;
  role: AdminRole;
};

declare global {
  namespace Express {
    interface Request {
      admin?: AdminIdentity;
    }
  }
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  const cookieHeader = req.headers.cookie || "";
  const cookieToken = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("ecommexe_admin_session="))
    ?.slice("ecommexe_admin_session=".length);

  const token = cookieToken ? decodeURIComponent(cookieToken) : bearerToken;

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Admin authentication required.",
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
    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.adminId !== "string" ||
      !/^\d+$/.test(decoded.adminId)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT id, role, session_version
       FROM admin_users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [decoded.adminId]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: "Admin account is inactive or unavailable.",
      });
      return;
    }

    const currentVersion = Number(result.rows[0].session_version);
    const tokenVersion = decoded.sessionVersion ?? 0;

    if (
      typeof tokenVersion !== "number" ||
      !Number.isInteger(tokenVersion) ||
      tokenVersion !== currentVersion
    ) {
      res.status(401).json({
        success: false,
        message: "Your admin session has expired. Please sign in again.",
      });
      return;
    }

    req.admin = {
      id: String(result.rows[0].id),
      role: result.rows[0].role as AdminRole,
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

    console.error("Admin authentication failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to authenticate admin.",
    });
  }
};
