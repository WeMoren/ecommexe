
import { Router } from "express";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import pool from "../config/database.js";
import { resolveGoogleCustomer } from "../services/customerIdentity.js";

const router = Router();
const googleClient = new OAuth2Client();

const COOKIE_NAME = "ecommexe_customer_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/customer",
};

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/google", async (req, res) => {
  const credential =
    typeof req.body?.credential === "string"
      ? req.body.credential
      : "";

  const phone =
    typeof req.body?.phone === "string"
      ? req.body.phone.trim()
      : undefined;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.JWT_SECRET;

  if (!clientId || !secret) {
    return res.status(500).json({
      success: false,
      message: "Google authentication is not configured.",
    });
  }

  if (!credential || credential.length > 10000) {
    return res.status(400).json({
      success: false,
      message: "A valid Google credential is required.",
    });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload?.sub ||
      !payload.email ||
      payload.email_verified !== true ||
      !payload.name
    ) {
      return res.status(401).json({
        success: false,
        message: "Google account verification failed.",
      });
    }

    const identity = await resolveGoogleCustomer({
      googleSubject: payload.sub,
      email: payload.email,
      fullName: payload.name,
      phone,
    });

    if (identity.status === "account_conflict") {
      return res.status(409).json({
        success: false,
        code: "ACCOUNT_CONFLICT",
        message:
          "This email is already associated with another sign-in method. Sign in using that method first.",
      });
    }

    if (identity.status === "created" ||
        identity.status === "existing" ||
        identity.status === "upgraded") {
      const result = await pool.query(
        `SELECT
           id,
           full_name,
           email,
           phone,
           avatar_url,
           session_version
         FROM customers
         WHERE id = $1
           AND email_verified_at IS NOT NULL
         LIMIT 1`,
        [identity.customerId]
      );

      if (result.rows.length === 0) {
        throw new Error("GOOGLE_CUSTOMER_NOT_FOUND");
      }

      const customer = result.rows[0];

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
        message: "Google sign-in successful.",
        customer: {
          id: String(customer.id),
          fullName: customer.full_name,
          email: customer.email,
          phone: customer.phone,
          avatarUrl: customer.avatar_url,
        },
      });
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "GOOGLE_PHONE_REQUIRED"
    ) {
      return res.status(400).json({
        success: false,
        code: "PHONE_REQUIRED",
        message: "A phone number is required to create your account.",
      });
    }

    console.error("Google customer authentication failed:", error);

    return res.status(401).json({
      success: false,
      message: "Unable to authenticate with Google.",
    });
  }
});

export default router;
