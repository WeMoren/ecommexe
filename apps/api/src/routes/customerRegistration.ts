
import { Router } from "express";
import {
  createPendingCustomerRegistration,
  verifyCustomerRegistration,
} from "../services/customerRegistration.js";
import { sendCustomerVerificationEmail } from "../services/email.js";

const router = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/register", async (req, res) => {
  const body = req.body ?? {};

  const fullName =
    typeof body.fullName === "string" ? body.fullName : "";
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  const phone =
    typeof body.phone === "string" ? body.phone : "";
  const password =
    typeof body.password === "string" ? body.password : "";

  if (!fullName.trim() || !email || !phone.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: "All registration fields are required.",
    });
  }

  if (process.env.NODE_ENV === "production") {
    const sender = process.env.RESEND_FROM_EMAIL?.toLowerCase();

    if (!sender || sender.includes("@resend.dev")) {
      return res.status(503).json({
        success: false,
        message: "Customer registration email is not configured.",
      });
    }
  } else {
    const testRecipient =
      process.env.RESEND_TEST_RECIPIENT?.trim().toLowerCase();

    if (!testRecipient) {
      return res.status(503).json({
        success: false,
        message: "Development email recipient is not configured.",
      });
    }

    if (email !== testRecipient) {
      return res.status(403).json({
        success: false,
        message: "Development registration is restricted to the configured test recipient.",
      });
    }
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(503).json({
      success: false,
      message: "Registration email service is unavailable.",
    });
  }

  try {
    const registration = await createPendingCustomerRegistration({
      fullName,
      email,
      phone,
      password,
    });

    if (registration.verificationToken) {
      const verificationUrl = new URL(
        "/verify-email",
        process.env.WEB_ORIGIN || "http://localhost:3000"
      );

      verificationUrl.searchParams.set(
        "token",
        registration.verificationToken
      );

      await sendCustomerVerificationEmail({
        to: email,
        fullName: fullName.trim(),
        verificationUrl: verificationUrl.toString(),
      });
    }

    return res.status(202).json({
      success: true,
      message:
        "If this address can be registered, a verification email will be sent.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "INVALID_REGISTRATION_DETAILS" ||
        error.message === "INVALID_PASSWORD")
    ) {
      return res.status(400).json({
        success: false,
        message:
          error.message === "INVALID_PASSWORD"
            ? "Password must be at least 12 characters and no more than 72 bytes."
            : "Please provide valid registration details.",
      });
    }

    console.error("Customer registration failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process customer registration.",
    });
  }
});

router.post("/verify-email", async (req, res) => {
  const token =
    typeof req.body?.token === "string" ? req.body.token : "";

  if (!token) {
    return res.status(400).json({
      success: false,
      message: "A verification token is required.",
    });
  }

  try {
    const customerId = await verifyCustomerRegistration(token);

    if (!customerId) {
      return res.status(400).json({
        success: false,
        message: "This verification link is invalid or has expired.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your email address has been verified successfully.",
    });
  } catch (error) {
    console.error("Customer email verification failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your email address.",
    });
  }
});

export default router;
