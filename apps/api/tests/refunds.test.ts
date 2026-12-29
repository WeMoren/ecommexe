import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { reserveRefund, processRefund } from "../src/services/refunds.js";
process.env.PAYSTACK_SECRET_KEY = "sk_test_refund_workflow";

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

type Fixture = {
  orderId: string;
  paymentId: string;
  adminId: string;
  cleanup: () => Promise<void>;
};

async function createFixture(
  paymentStatus = "success"
): Promise<Fixture> {
  const client = await pool.connect();
  const suffix = randomUUID();

  let orderId = "";
  let paymentId = "";
  let adminId = "";
  let customerId = "";

  try {
    await client.query("BEGIN");

    const customer = await client.query(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Refund Test Customer", `${suffix}@example.test`, "08000000000"]
    );

    customerId = customer.rows[0].id;

    const admin = await client.query(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Refund Test Admin", `admin-${suffix}@example.test`, "test-hash"]
    );

    adminId = admin.rows[0].id;

    const order = await client.query(
      `INSERT INTO orders (
         customer_id, order_number, total_amount,
         delivery_address, status
       )
       VALUES ($1, $2, $3, $4, 'paid')
       RETURNING id`,
      [customerId, `REFUND-${suffix}`, 3000, "Test delivery address"]
    );

    orderId = order.rows[0].id;

    const payment = await client.query(
      `INSERT INTO payments (
         order_id, provider, reference,
         amount, currency, status, paid_at
       )
       VALUES ($1, 'paystack', $2, 3000, 'NGN', $3, NOW())
       RETURNING id`,
      [orderId, `EXE-PAY-${suffix}`, paymentStatus]
    );

    paymentId = payment.rows[0].id;

    await client.query(
      `UPDATE orders
       SET paid_payment_id = $1
       WHERE id = $2`,
      [paymentId, orderId]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    orderId,
    paymentId,
    adminId,
    cleanup: async () => {
      const cleanupClient = await pool.connect();

      try {
        await cleanupClient.query("BEGIN");

        await cleanupClient.query(
          `DELETE FROM refund_status_history
           WHERE refund_id IN (
             SELECT id FROM refunds WHERE payment_id = $1
           )`,
          [paymentId]
        );

        await cleanupClient.query(
            "DELETE FROM refund_items WHERE refund_id IN (SELECT id FROM refunds WHERE payment_id = $1)",
            [paymentId]
        );

        await cleanupClient.query(
            "DELETE FROM refunds WHERE payment_id = $1",
            [paymentId]
        );

        await cleanupClient.query(
          `DELETE FROM refund_items
           WHERE refund_id IN (
             SELECT id FROM refunds WHERE payment_id = $1
           )`,
          [paymentId]
        );

       await cleanupClient.query(
            `UPDATE orders
            SET paid_payment_id = NULL
            WHERE id = $1`,
            [orderId]
            );

await cleanupClient.query(
  "DELETE FROM payments WHERE id = $1",
  [paymentId]
);

        await cleanupClient.query(
          "DELETE FROM payments WHERE id = $1",
          [paymentId]
        );

        await cleanupClient.query(
          "DELETE FROM orders WHERE id = $1",
          [orderId]
        );

        await cleanupClient.query(
          "DELETE FROM admin_users WHERE id = $1",
          [adminId]
        );

        await cleanupClient.query(
          "DELETE FROM customers WHERE id = $1",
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

after(async () => {
  await pool.end();
});

test("reserves a refund and records its initial history", async () => {
  const fixture = await createFixture();

  try {
    const refund = await reserveRefund({
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 1000,
      reason: "Customer cancellation",
      idempotencyKey: randomUUID(),
      requestedBy: fixture.adminId,
    });

    assert.equal(refund.status, "pending");
    assert.equal(Number(refund.amount), 1000);

    const history = await pool.query(
      `SELECT previous_status, new_status, source
       FROM refund_status_history
       WHERE refund_id = $1`,
      [refund.id]
    );

    assert.equal(history.rows.length, 1);
    assert.equal(history.rows[0].previous_status, null);
    assert.equal(history.rows[0].new_status, "pending");
    assert.equal(history.rows[0].source, "admin");
  } finally {
    await fixture.cleanup();
  }
});

test("reuses an existing refund for the same idempotency key", async () => {
  const fixture = await createFixture();
  const idempotencyKey = randomUUID();

  try {
    const input = {
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 1000,
      reason: "Customer cancellation",
      idempotencyKey,
      requestedBy: fixture.adminId,
    };

    const first = await reserveRefund(input);
    const second = await reserveRefund(input);

    assert.equal(second.id, first.id);

    const count = await pool.query(
      "SELECT COUNT(*) FROM refunds WHERE payment_id = $1",
      [fixture.paymentId]
    );

    assert.equal(Number(count.rows[0].count), 1);
  } finally {
    await fixture.cleanup();
  }
});

test("rejects refunds exceeding the remaining payment balance", async () => {
  const fixture = await createFixture();

  try {
    await reserveRefund({
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 2000,
      reason: "First partial refund",
      idempotencyKey: randomUUID(),
      requestedBy: fixture.adminId,
    });

    await assert.rejects(
      reserveRefund({
        orderId: fixture.orderId,
        paymentId: fixture.paymentId,
        amount: 1500,
        reason: "Second partial refund",
        idempotencyKey: randomUUID(),
        requestedBy: fixture.adminId,
      }),
      { message: "REFUND_EXCEEDS_REMAINING_BALANCE" }
    );
  } finally {
    await fixture.cleanup();
  }
});

test("rejects refunds for unsuccessful payments", async () => {
  const fixture = await createFixture("pending");

  try {
    await assert.rejects(
      reserveRefund({
        orderId: fixture.orderId,
        paymentId: fixture.paymentId,
        amount: 1000,
        reason: "Customer cancellation",
        idempotencyKey: randomUUID(),
        requestedBy: fixture.adminId,
      }),
      { message: "PAYMENT_NOT_SUCCESSFUL" }
    );
  } finally {
    await fixture.cleanup();
  }
});
test("processes a refund successfully through Paystack", async () => {
  const fixture = await createFixture();

  try {
    const refund = await reserveRefund({
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 1000,
      reason: "Customer cancellation",
      idempotencyKey: randomUUID(),
      requestedBy: fixture.adminId,
    });

    let requestBody: Record<string, unknown> = {};

    const mockRequest: typeof fetch = async (_url, init) => {
      requestBody = JSON.parse(String(init?.body));

      return new Response(
        JSON.stringify({
          status: true,
          message: "Refund processed successfully.",
          data: {
            id: 12345,
            reference: requestBody.reference,
            status: "processed",
          },
        }),
        { status: 200 }
      );
    };

    const status = await processRefund(refund.id, mockRequest);

    assert.equal(status, "processed");
    assert.equal(requestBody.amount, 100000);
    assert.equal(requestBody.transaction, `EXE-PAY-${requestBody.transaction?.toString().split("EXE-PAY-")[1]}`);

    const history = await pool.query(
      `SELECT new_status
       FROM refund_status_history
       WHERE refund_id = $1
       ORDER BY created_at ASC`,
      [refund.id]
    );

    assert.deepEqual(
      history.rows.map((row) => row.new_status),
      ["pending", "processing", "processed"]
    );
  } finally {
    await fixture.cleanup();
  }
});

test("marks a definite Paystack refund failure as failed", async () => {
  const fixture = await createFixture();

  try {
    const refund = await reserveRefund({
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 1000,
      reason: "Customer cancellation",
      idempotencyKey: randomUUID(),
      requestedBy: fixture.adminId,
    });

    const mockRequest: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          status: false,
          message: "Refund request rejected.",
        }),
        { status: 400 }
      );

    const status = await processRefund(refund.id, mockRequest);

    assert.equal(status, "failed");
  } finally {
    await fixture.cleanup();
  }
});

test("reconciles an uncertain refund without submitting it twice", async () => {
  const fixture = await createFixture();

  try {
    const refund = await reserveRefund({
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
      amount: 1000,
      reason: "Customer cancellation",
      idempotencyKey: randomUUID(),
      requestedBy: fixture.adminId,
    });

    let postCount = 0;
    let getCount = 0;

    const uncertainRequest: typeof fetch = async (_url, init) => {
      if (init?.method === "GET") {
        getCount++;

        return new Response(
          JSON.stringify({
            status: true,
            message: "Refund found.",
            data: [{
              id: 12345,
              reference: refund.reference,
              status: "processed",
            }],
          }),
          { status: 200 }
        );
      }

      postCount++;
      throw new Error("Network connection lost.");
    };

    const firstStatus = await processRefund(
      refund.id,
      uncertainRequest
    );

    assert.equal(firstStatus, "needs-attention");

    const secondStatus = await processRefund(
      refund.id,
      uncertainRequest
    );

    assert.equal(secondStatus, "processed");
    assert.equal(postCount, 1);
    assert.equal(getCount, 1);
  } finally {
    await fixture.cleanup();
  }
});
