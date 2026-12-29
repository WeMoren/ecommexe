import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import pg from "pg";
import webhookRouter from "../src/routes/webhook.js";
import { reserveRefund } from "../src/services/refunds.js";

process.env.PAYSTACK_SECRET_KEY = "sk_test_refund_webhook";

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const app = express();
app.use(express.raw({ type: "application/json" }), webhookRouter);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");

const address = server.address();

if (!address || typeof address === "string") {
  throw new Error("Could not start webhook test server.");
}

const webhookUrl = `http://127.0.0.1:${address.port}`;

type Fixture = {
  paymentId: string;
  orderId: string;
  refundId: string;
  reference: string;
  cleanup: () => Promise<void>;
};

async function createFixture(): Promise<Fixture> {
  const client = await pool.connect();
  const suffix = randomUUID();

  let customerId = "";
  let adminId = "";
  let orderId = "";
  let paymentId = "";

  try {
    await client.query("BEGIN");

    const customer = await client.query(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3) RETURNING id`,
      ["Webhook Test Customer", `${suffix}@example.test`, "08000000000"]
    );
    customerId = customer.rows[0].id;

    const admin = await client.query(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3) RETURNING id`,
      ["Webhook Test Admin", `admin-${suffix}@example.test`, "test-hash"]
    );
    adminId = admin.rows[0].id;

    const order = await client.query(
      `INSERT INTO orders (
         customer_id, order_number, total_amount,
         delivery_address, status
       )
       VALUES ($1, $2, $3, $4, 'paid') RETURNING id`,
      [customerId, `WEBHOOK-${suffix}`, 3000, "Test delivery address"]
    );
    orderId = order.rows[0].id;

    const payment = await client.query(
      `INSERT INTO payments (
         order_id, provider, reference,
         amount, currency, status, paid_at
       )
       VALUES ($1, 'paystack', $2, 3000, 'NGN', 'success', NOW())
       RETURNING id`,
      [orderId, `EXE-WEBHOOK-${suffix}`]
    );
    paymentId = payment.rows[0].id;

    await client.query(
      `UPDATE orders SET paid_payment_id = $1 WHERE id = $2`,
      [paymentId, orderId]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  const refund = await reserveRefund({
    orderId,
    paymentId,
    amount: 1000,
    reason: "Webhook integration test",
    idempotencyKey: randomUUID(),
    requestedBy: adminId,
  });

  return {
    paymentId,
    orderId,
    refundId: refund.id,
    reference: refund.reference,
    cleanup: async () => {
      const cleanupClient = await pool.connect();

      try {
        await cleanupClient.query("BEGIN");

        await cleanupClient.query(
          `DELETE FROM refund_status_history WHERE refund_id = $1`,
          [refund.id]
        );
        await cleanupClient.query(
          `DELETE FROM refund_items WHERE refund_id = $1`,
          [refund.id]
        );
        await cleanupClient.query(
          `DELETE FROM refunds WHERE id = $1`,
          [refund.id]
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

async function sendWebhook(
  event: object,
  invalidSignature = false
): Promise<Response> {
  const body = Buffer.from(JSON.stringify(event));
  const signature = createHmac(
    "sha512",
    process.env.PAYSTACK_SECRET_KEY!
  )
    .update(body)
    .digest("hex");

  return fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-paystack-signature": invalidSignature ? "invalid" : signature,
    },
    body,
  });
}

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
});

test("rejects refund webhooks with an invalid signature", async () => {
  const fixture = await createFixture();

  try {
    const response = await sendWebhook(
      {
        event: "refund.processed",
        data: {
          id: 12345,
          refund_reference: fixture.reference,
        },
      },
      true
    );

    assert.equal(response.status, 401);

    const result = await pool.query(
      `SELECT status FROM refunds WHERE id = $1`,
      [fixture.refundId]
    );

    assert.equal(result.rows[0].status, "pending");
  } finally {
    await fixture.cleanup();
  }
});

test("updates a refund when Paystack confirms it was processed", async () => {
  const fixture = await createFixture();

  try {
    const response = await sendWebhook({
      event: "refund.processed",
      data: {
        id: 12345,
        refund_reference: fixture.reference,
      },
    });

    assert.equal(response.status, 200);

    const result = await pool.query(
      `SELECT status, provider_refund_id, processed_at
       FROM refunds WHERE id = $1`,
      [fixture.refundId]
    );

    assert.equal(result.rows[0].status, "processed");
    assert.equal(result.rows[0].provider_refund_id, "12345");
    assert.ok(result.rows[0].processed_at);

    const history = await pool.query(
      `SELECT new_status, source
       FROM refund_status_history
       WHERE refund_id = $1
       ORDER BY created_at`,
      [fixture.refundId]
    );

    assert.deepEqual(
      history.rows.map((row) => row.new_status),
      ["pending", "processed"]
    );
    assert.equal(history.rows[1].source, "paystack");
  } finally {
    await fixture.cleanup();
  }
});

test("does not duplicate history when Paystack sends the same event twice", async () => {
  const fixture = await createFixture();

  try {
    const event = {
      event: "refund.processed",
      data: {
        id: 12345,
        refund_reference: fixture.reference,
      },
    };

    const firstResponse = await sendWebhook(event);
    const secondResponse = await sendWebhook(event);

    assert.equal(firstResponse.status, 200);
    assert.equal(secondResponse.status, 200);

    const history = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM refund_status_history
       WHERE refund_id = $1 AND source = 'paystack'`,
      [fixture.refundId]
    );

    assert.equal(history.rows[0].count, 1);
  } finally {
    await fixture.cleanup();
  }
});

test("acknowledges an unmatched refund webhook without changing records", async () => {
  const response = await sendWebhook({
    event: "refund.processed",
    data: {
      id: 987654321,
      refund_reference: `UNKNOWN-${randomUUID()}`,
    },
  });

  assert.equal(response.status, 200);
});
