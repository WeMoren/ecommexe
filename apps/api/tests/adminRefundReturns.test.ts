import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import pg from "pg";
import adminOrdersRouter from "../src/routes/adminOrders.js";

const { Pool } = pg;

process.env.JWT_SECRET ||= "test-admin-refund-returns-secret";

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const app = express();
app.use(express.json());
app.use("/api/admin/orders", adminOrdersRouter);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");

const address = server.address();

if (!address || typeof address === "string") {
  throw new Error("Could not start admin return test server.");
}

const baseUrl = `http://127.0.0.1:${address.port}/api/admin/orders`;

type Fixture = {
  adminId: string;
  orderId: string;
  refundId: string;
  orderItemId: string;
  productId: string;
  token: string;
  cleanup: () => Promise<void>;
};

async function createFixture(status = "processed"): Promise<Fixture> {
  const client = await pool.connect();
  const suffix = randomUUID();

  let customerId = "";
  let adminId = "";
  let categoryId = "";
  let productId = "";
  let orderId = "";
  let paymentId = "";
  let orderItemId = "";
  let refundId = "";

  try {
    await client.query("BEGIN");

    const customer = await client.query(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3) RETURNING id`,
      ["Admin Return Test Customer", `${suffix}@example.test`, "08000000000"]
    );
    customerId = String(customer.rows[0].id);

    const admin = await client.query(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3) RETURNING id`,
      ["Admin Return Test", `admin-${suffix}@example.test`, "test-hash"]
    );
    adminId = String(admin.rows[0].id);

    const category = await client.query(
      `INSERT INTO categories (name, slug)
       VALUES ($1, $2) RETURNING id`,
      [`Return Test ${suffix}`, `return-test-${suffix}`]
    );
    categoryId = String(category.rows[0].id);

    const product = await client.query(
      `INSERT INTO products (
         category_id, sku, name, slug, description, price,
         image_url, stock_quantity, track_inventory
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id`,
      [
        categoryId,
        `RET-${suffix}`,
        "Return Test Product",
        `return-product-${suffix}`,
        "Test product",
        1000,
        "https://example.test/product.jpg",
        7,
      ]
    );
    productId = String(product.rows[0].id);

    const order = await client.query(
      `INSERT INTO orders (
         customer_id, order_number, total_amount,
         delivery_address, status, inventory_reserved
       )
       VALUES ($1, $2, $3, $4, 'paid', TRUE)
       RETURNING id`,
      [customerId, `RET-${suffix}`, 3000, "Test delivery address"]
    );
    orderId = String(order.rows[0].id);

    const payment = await client.query(
      `INSERT INTO payments (
         order_id, provider, reference,
         amount, currency, status, paid_at
       )
       VALUES ($1, 'paystack', $2, 3000, 'NGN', 'success', NOW())
       RETURNING id`,
      [orderId, `PAY-RET-${suffix}`]
    );
    paymentId = String(payment.rows[0].id);

    await client.query(
      `UPDATE orders SET paid_payment_id = $1 WHERE id = $2`,
      [paymentId, orderId]
    );

    const orderItem = await client.query(
      `INSERT INTO order_items (
         order_id, product_id, product_name,
         quantity, unit_price, subtotal
       )
       VALUES ($1, $2, $3, 3, 1000, 3000)
       RETURNING id`,
      [orderId, productId, "Return Test Product"]
    );
    orderItemId = String(orderItem.rows[0].id);

    await client.query(
      `INSERT INTO inventory_reservations (
         order_id, product_id, quantity, status, expires_at
       )
       VALUES ($1, $2, 3, 'consumed', NOW() + INTERVAL '30 minutes')`,
      [orderId, productId]
    );

    const refund = await client.query(
      `INSERT INTO refunds (
         payment_id, amount, currency, reference,
         idempotency_key, status, reason, requested_by, processed_at
       )
       VALUES (
         $1, 1000, 'NGN', $2, $3, $4::varchar,
         'Admin return test', $5,
         CASE WHEN $4::varchar = 'processed' THEN NOW() ELSE NULL END
       )
       RETURNING id`,
      [paymentId, `REF-${suffix}`, suffix, status, adminId]
    );
    refundId = String(refund.rows[0].id);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  const secret = process.env.JWT_SECRET!;

  const token = jwt.sign(
    { adminId },
    secret,
    { expiresIn: "8h" }
  );

  return {
    adminId,
    orderId,
    refundId,
    orderItemId,
    productId,
    token,
    cleanup: async () => {
      const cleanupClient = await pool.connect();

      try {
        await cleanupClient.query("BEGIN");

        await cleanupClient.query(
          `DELETE FROM refund_status_history WHERE refund_id = $1`,
          [refundId]
        );
        await cleanupClient.query(
          `DELETE FROM refund_items WHERE refund_id = $1`,
          [refundId]
        );
        await cleanupClient.query(
          `DELETE FROM refunds WHERE id = $1`,
          [refundId]
        );
        await cleanupClient.query(
          `DELETE FROM inventory_movements WHERE product_id = $1`,
          [productId]
        );
        await cleanupClient.query(
          `DELETE FROM inventory_reservations WHERE order_id = $1`,
          [orderId]
        );
        await cleanupClient.query(
          `DELETE FROM order_items WHERE order_id = $1`,
          [orderId]
        );
        await cleanupClient.query(
          `UPDATE orders SET paid_payment_id = NULL WHERE id = $1`,
          [orderId]
        );
        await cleanupClient.query(
          `DELETE FROM payments WHERE id = $1`,
          [paymentId]
        );
        await cleanupClient.query(
          `DELETE FROM orders WHERE id = $1`,
          [orderId]
        );
        await cleanupClient.query(
          `DELETE FROM products WHERE id = $1`,
          [productId]
        );
        await cleanupClient.query(
          `DELETE FROM categories WHERE id = $1`,
          [categoryId]
        );
        await cleanupClient.query(
          `DELETE FROM admin_users WHERE id = $1`,
          [adminId]
        );
        await cleanupClient.query(
          `DELETE FROM customers WHERE id = $1`,
          [customerId]
        );

        await cleanupClient.query("COMMIT");
      } catch (error) {
        await cleanupClient.query("ROLLBACK");
        throw error;
      } finally {
        cleanupClient.release();
      }
    },
  };
}

async function sendReturn(
  fixture: Fixture,
  body: unknown,
  token = fixture.token
): Promise<Response> {
  return fetch(
    `${baseUrl}/${fixture.orderId}/refunds/${fixture.refundId}/returns`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    }
  );
}

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
});

test("rejects return requests without admin authentication", async () => {
  const fixture = await createFixture();

  try {
    const response = await sendReturn(
      fixture,
      {
        items: [{
          orderItemId: fixture.orderItemId,
          quantityReturned: 1,
          quantityToRestock: 1,
        }],
      },
      ""
    );

    assert.equal(response.status, 401);
  } finally {
    await fixture.cleanup();
  }
});

test("rejects malformed return payloads", async () => {
  const fixture = await createFixture();

  try {
    const response = await sendReturn(fixture, { items: "invalid" });

    assert.equal(response.status, 400);
  } finally {
    await fixture.cleanup();
  }
});

test("records an authenticated return and restores stock", async () => {
  const fixture = await createFixture();

  try {
    const response = await sendReturn(fixture, {
      items: [{
        orderItemId: fixture.orderItemId,
        quantityReturned: 2,
        quantityToRestock: 1,
      }],
    });

    assert.equal(response.status, 200);

    const body = await response.json() as {
      success: boolean;
    };

    assert.equal(body.success, true);

    const stock = await pool.query(
      `SELECT stock_quantity FROM products WHERE id = $1`,
      [fixture.productId]
    );

    assert.equal(stock.rows[0].stock_quantity, 8);

    const recorded = await pool.query(
      `SELECT quantity_returned, quantity_to_restock, returned_by
       FROM refund_items
       WHERE refund_id = $1 AND order_item_id = $2`,
      [fixture.refundId, fixture.orderItemId]
    );

    assert.equal(recorded.rows.length, 1);
    assert.equal(recorded.rows[0].quantity_returned, 2);
    assert.equal(recorded.rows[0].quantity_to_restock, 1);
    assert.equal(String(recorded.rows[0].returned_by), fixture.adminId);
  } finally {
    await fixture.cleanup();
  }
});

test("rejects returns when the refund has not been processed", async () => {
  const fixture = await createFixture("pending");

  try {
    const response = await sendReturn(fixture, {
      items: [{
        orderItemId: fixture.orderItemId,
        quantityReturned: 1,
        quantityToRestock: 1,
      }],
    });

    assert.equal(response.status, 409);

    const stock = await pool.query(
      `SELECT stock_quantity FROM products WHERE id = $1`,
      [fixture.productId]
    );

    assert.equal(stock.rows[0].stock_quantity, 7);
  } finally {
    await fixture.cleanup();
  }
});
