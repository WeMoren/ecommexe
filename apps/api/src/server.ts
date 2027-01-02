import "dotenv/config";

import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pool from "./config/database.js";
import adminAuthRouter from "./routes/adminAuth.js";
import adminRouter from "./routes/admin.js";
import ordersRouter from "./routes/orders.js";
import paymentsRouter from "./routes/payments.js";
import webhookRouter from "./routes/webhook.js";
import productsRouter from "./routes/products.js";
import adminProductsRouter from "./routes/adminProducts.js";
import adminInventoryRouter from "./routes/adminInventory.js";
import adminCategoriesRouter from "./routes/adminCategories.js";
import adminOrdersRouter from "./routes/adminOrders.js";
import categoriesRouter from "./routes/categories.js";
import adminUploadsRouter from "./routes/adminUploads.js";
import customerAuthRouter from "./routes/customerAuth.js";
import customerGoogleAuthRouter from "./routes/customerGoogleAuth.js";
import customerRegistrationRouter from "./routes/customerRegistration.js";

const app = express();

// Trust the Vercel proxy so rate limiting uses the correct client IP.
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT) || 5000;
const WEB_ORIGIN = process.env.WEB_ORIGIN || "http://localhost:3000";

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

const customerAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

const customerGoogleAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many Google sign-in attempts. Please try again later.",
  },
});

const customerRegistrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

const customerVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many email verification attempts. Please try again later.",
  },
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many checkout attempts. Please try again later.",
  },
});

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification attempts. Please try again later.",
  },
});

app.use(helmet());
app.use(cors({ origin: WEB_ORIGIN, credentials: true }));

// Paystack webhook must receive the raw request body.
// This must come before express.json() and general API rate limiting.
app.use(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  webhookRouter
);

app.use(express.json({ limit: "100kb" }));

app.use("/api", generalLimiter);

app.use("/api/admin/auth/login", adminAuthLimiter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin", adminProductsRouter);
app.use("/api/admin/inventory", adminInventoryRouter);
app.use("/api/admin/categories", adminCategoriesRouter);
app.use("/api/admin/uploads", adminUploadsRouter);
app.use("/api/admin/orders", adminOrdersRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/customer/auth/login", customerAuthLimiter);
app.use("/api/customer/auth", customerAuthRouter);
app.use(
  "/api/customer/auth",
  customerGoogleAuthLimiter,
  customerGoogleAuthRouter
);

app.use("/api/customer/register", customerRegistrationLimiter);
app.use("/api/customer/verify-email", customerVerificationLimiter);
app.use("/api/customer", customerRegistrationRouter);

app.use("/api/orders", orderLimiter, ordersRouter);
app.use("/api/payments", verificationLimiter, paymentsRouter);


app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "EcommExe API and database are healthy.",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database connection unavailable.",
      timestamp: new Date().toISOString(),
    });
  }
});

async function startServer() {
  try {
    await pool.query("SELECT NOW()");

    const result = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN (
        'admin_users',
        'categories',
        'customers',
        'customer_identity_merges',
        'customer_pending_registrations',
        'inventory_movements',
        'inventory_reservations',
        'order_items',
        'orders',
        'payments',
        'products',
        'order_status_history',
        'refunds',
        'refund_items',
        'refund_status_history'
      )
      ORDER BY table_name;
    `);

    if (result.rows.length !== 15) {
      throw new Error(
        `Expected 15 database tables, found ${result.rows.length}.`
      );
    }

    console.log("PostgreSQL database connected successfully.");
    console.log("All 15 EcommExe database tables verified.");

    app.listen(PORT, () => {
      console.log(`EcommExe API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Database startup check failed:", error);
    process.exit(1);
  }
}

startServer();
