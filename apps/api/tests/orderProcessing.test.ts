
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import {
  updateOrderStatus,
} from "../src/services/orderProcessing.js";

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
  adminId: string;
};

async function withFixture(
  callback: (
    client: pg.PoolClient,
    fixture: Fixture
  ) => Promise<void>,
  initialStatus = "pending"
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const suffix = randomUUID();

    const customer = await client.query<{ id: string }>(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Order Processing Test Customer", `${suffix}@example.test`, "08000000000"]
    );

    const admin = await client.query<{ id: string }>(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Order Processing Test Admin", `admin-${suffix}@example.test`, "test-hash"]
    );

    const order = await client.query<{ id: string }>(
      `INSERT INTO orders (
         customer_id, order_number,
         total_amount, delivery_address, status
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        customer.rows[0].id,
        `PROCESSING-${suffix}`,
        3000,
        "Test delivery address",
        initialStatus,
      ]
    );

    await callback(client, {
      orderId: order.rows[0].id,
      adminId: admin.rows[0].id,
    });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

after(async () => {
  await pool.end();
});

test("moves a paid order to processing and records history", async () => {
  await withFixture(async (client, fixture) => {
    const result = await updateOrderStatus(
      client,
      fixture.orderId,
      "processing",
      fixture.adminId,
      "Preparation started"
    );

    assert.equal(result.previous_status, "paid");
    assert.equal(result.new_status, "processing");
    assert.equal(result.changed_by, fixture.adminId);
    assert.equal(result.note, "Preparation started");

    const order = await client.query(
      "SELECT status FROM orders WHERE id = $1",
      [fixture.orderId]
    );

    assert.equal(order.rows[0].status, "processing");

    const history = await client.query(
      `SELECT previous_status, new_status, changed_by, note
       FROM order_status_history
       WHERE order_id = $1`,
      [fixture.orderId]
    );

    assert.equal(history.rows.length, 1);
    assert.equal(history.rows[0].new_status, "processing");
    assert.equal(history.rows[0].changed_by, fixture.adminId);
  }, "paid");
});

test("supports the complete fulfilment lifecycle", async () => {
  await withFixture(async (client, fixture) => {
    const transitions = [
      ["processing", "paid"],
      ["shipped", "processing"],
      ["delivered", "shipped"],
    ] as const;

    for (const [nextStatus] of transitions) {
      await updateOrderStatus(
        client,
        fixture.orderId,
        nextStatus,
        fixture.adminId
      );
    }

    const order = await client.query(
      "SELECT status FROM orders WHERE id = $1",
      [fixture.orderId]
    );

    assert.equal(order.rows[0].status, "delivered");

    const history = await client.query(
      `SELECT previous_status, new_status
       FROM order_status_history
       WHERE order_id = $1
       ORDER BY id ASC`,
      [fixture.orderId]
    );

    assert.deepEqual(
      history.rows.map((entry) => [
        entry.previous_status,
        entry.new_status,
      ]),
      [
        ["paid", "processing"],
        ["processing", "shipped"],
        ["shipped", "delivered"],
      ]
    );
  }, "paid");
});

test("rejects manually marking a pending order as processing", async () => {
  await withFixture(async (client, fixture) => {
    await assert.rejects(
      updateOrderStatus(
        client,
        fixture.orderId,
        "processing",
        fixture.adminId
      ),
      /ORDER_STATUS_NOT_PROCESSABLE:pending/
    );

    const order = await client.query(
      "SELECT status FROM orders WHERE id = $1",
      [fixture.orderId]
    );

    assert.equal(order.rows[0].status, "pending");
  });
});

test("rejects skipped fulfilment stages", async () => {
  await withFixture(async (client, fixture) => {
    await assert.rejects(
      updateOrderStatus(
        client,
        fixture.orderId,
        "shipped",
        fixture.adminId
      ),
      /INVALID_ORDER_TRANSITION:paid:shipped/
    );

    const order = await client.query(
      "SELECT status FROM orders WHERE id = $1",
      [fixture.orderId]
    );

    assert.equal(order.rows[0].status, "paid");
  }, "paid");
});

test("rejects repeated status transitions", async () => {
  await withFixture(async (client, fixture) => {
    await updateOrderStatus(
      client,
      fixture.orderId,
      "processing",
      fixture.adminId
    );

    await assert.rejects(
      updateOrderStatus(
        client,
        fixture.orderId,
        "processing",
        fixture.adminId
      ),
      /INVALID_ORDER_TRANSITION:processing:processing/
    );

    const history = await client.query(
      "SELECT id FROM order_status_history WHERE order_id = $1",
      [fixture.orderId]
    );

    assert.equal(history.rows.length, 1);
  }, "paid");
});

test("rejects transitions for a missing order", async () => {
  await withFixture(async (client, fixture) => {
    const missingOrder = await client.query<{ id: string }>(
      "SELECT (COALESCE(MAX(id), 0) + 1)::text AS id FROM orders"
    );

    const missingOrderId = missingOrder.rows[0].id;

    await assert.rejects(
      updateOrderStatus(
        client,
        missingOrderId,
        "processing",
        fixture.adminId
      ),
      new RegExp(`ORDER_NOT_FOUND:${missingOrderId}`)
    );
  });
});

test("stores an empty note as null", async () => {
  await withFixture(async (client, fixture) => {
    const result = await updateOrderStatus(
      client,
      fixture.orderId,
      "processing",
      fixture.adminId,
      "   "
    );

    assert.equal(result.note, null);
  }, "paid");
});
