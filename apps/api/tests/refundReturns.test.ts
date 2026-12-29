import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { recordRefundReturn } from "../src/services/refundReturns.js";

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
  orderItemId: string;
  productId: string;
  paymentId: string;
  refundId: string;
  adminId: string;
  cleanup: () => Promise<void>;
};

async function createFixture(refundStatus = "processed"): Promise<Fixture> {
  const client = await pool.connect();
  const suffix = randomUUID();

  let orderId = "";
  let orderItemId = "";
  let productId = "";
  let paymentId = "";
  let refundId = "";
  let adminId = "";
  let customerId = "";
  let categoryId = "";

  try {
    await client.query("BEGIN");

    const category = await client.query(
      `INSERT INTO categories (name, slug)
       VALUES ($1, $2)
       RETURNING id`,
      [`Return Test Category ${suffix}`, `return-test-${suffix}`]
    );
    categoryId = category.rows[0].id;

    const customer = await client.query(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Return Test Customer", `${suffix}@example.test`, "08000000000"]
    );
    customerId = customer.rows[0].id;

    const admin = await client.query(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Return Test Admin", `return-admin-${suffix}@example.test`, "test-hash"]
    );
    adminId = admin.rows[0].id;

    const product = await client.query(
      `INSERT INTO products (
         category_id, sku, name, slug, description,
         price, image_url, stock_quantity, track_inventory
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id`,
      [
        categoryId,
        `RETURN-${suffix}`,
        "Return Test Product",
        `return-product-${suffix}`,
        "Temporary product for return integration tests",
        1000,
        "/test-image.jpg",
        7,
      ]
    );
    productId = product.rows[0].id;

    const order = await client.query(
      `INSERT INTO orders (
         customer_id, order_number, total_amount, delivery_address, status
       )
       VALUES ($1, $2, $3, $4, 'paid')
       RETURNING id`,
      [customerId, `RETURN-${suffix}`, 3000, "Test delivery address"]
    );
    orderId = order.rows[0].id;

    const payment = await client.query(
      `INSERT INTO payments (
         order_id, provider, reference, amount, currency, status, paid_at
       )
       VALUES ($1, 'paystack', $2, 3000, 'NGN', 'success', NOW())
       RETURNING id`,
      [orderId, `RETURN-PAY-${suffix}`]
    );
    paymentId = payment.rows[0].id;

    await client.query(
      `UPDATE orders
       SET paid_payment_id = $1, inventory_reserved = TRUE
       WHERE id = $2`,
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
    orderItemId = orderItem.rows[0].id;

    await client.query(
      `INSERT INTO inventory_reservations (
         order_id, product_id, quantity, status, expires_at
       )
       VALUES ($1, $2, 3, 'consumed', NOW() + INTERVAL '30 minutes')`,
      [orderId, productId]
    );

    const refund = await client.query(
      `INSERT INTO refunds (
         payment_id, amount, reference, idempotency_key,
         status, reason, requested_by, processed_at
       )
       VALUES ($1, 1000, $2, $3, $4, $5, $6,
               CASE WHEN $4::varchar = 'processed' THEN NOW() ELSE NULL END)
       RETURNING id`,
      [
        paymentId,
        `RETURN-REF-${suffix}`,
        `return-key-${suffix}`,
        refundStatus,
        "Returned goods",
        adminId,
      ]
    );
    refundId = refund.rows[0].id;

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    orderId,
    orderItemId,
    productId,
    paymentId,
    refundId,
    adminId,
    cleanup: async () => {
      const cleanupClient = await pool.connect();

      try {
        await cleanupClient.query("BEGIN");

        await cleanupClient.query(
          "DELETE FROM refund_status_history WHERE refund_id = $1",
          [refundId]
        );
        await cleanupClient.query(
          "DELETE FROM refund_items WHERE refund_id = $1",
          [refundId]
        );
        await cleanupClient.query(
          "DELETE FROM refunds WHERE id = $1",
          [refundId]
        );
        await cleanupClient.query(
          "DELETE FROM inventory_movements WHERE product_id = $1",
          [productId]
        );
        await cleanupClient.query(
          "DELETE FROM inventory_reservations WHERE order_id = $1",
          [orderId]
        );
        await cleanupClient.query(
          "DELETE FROM order_items WHERE order_id = $1",
          [orderId]
        );
        await cleanupClient.query(
          "UPDATE orders SET paid_payment_id = NULL WHERE id = $1",
          [orderId]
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
          "DELETE FROM products WHERE id = $1",
          [productId]
        );
        await cleanupClient.query(
          "DELETE FROM categories WHERE id = $1",
          [categoryId]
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

test("records a partial return, restores stock and attributes the admin", async () => {
  const fixture = await createFixture();

  try {
    await recordRefundReturn({
      orderId: fixture.orderId,
      refundId: fixture.refundId,
      adminId: fixture.adminId,
      items: [{
        orderItemId: fixture.orderItemId,
        quantityReturned: 2,
        quantityToRestock: 1,
      }],
    });

    const product = await pool.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );
    assert.equal(product.rows[0].stock_quantity, 8);

    const returned = await pool.query(
      `SELECT quantity_returned, quantity_to_restock,
              returned_by, restocked_at
       FROM refund_items
       WHERE refund_id = $1`,
      [fixture.refundId]
    );

    assert.equal(returned.rows.length, 1);
    assert.equal(returned.rows[0].quantity_returned, 2);
    assert.equal(returned.rows[0].quantity_to_restock, 1);
    assert.equal(String(returned.rows[0].returned_by), fixture.adminId);
    assert.ok(returned.rows[0].restocked_at);

    const movement = await pool.query(
      `SELECT movement_type, quantity_change, previous_stock, new_stock
       FROM inventory_movements
       WHERE product_id = $1 AND reference = (
         SELECT reference FROM refunds WHERE id = $2
       )`,
      [fixture.productId, fixture.refundId]
    );

    assert.equal(movement.rows.length, 1);
    assert.equal(movement.rows[0].movement_type, "return");
    assert.equal(movement.rows[0].quantity_change, 1);
    assert.equal(movement.rows[0].previous_stock, 7);
    assert.equal(movement.rows[0].new_stock, 8);
  } finally {
    await fixture.cleanup();
  }
});

test("records a returned item without restoring stock when restock quantity is zero", async () => {
  const fixture = await createFixture();

  try {
    await recordRefundReturn({
      orderId: fixture.orderId,
      refundId: fixture.refundId,
      adminId: fixture.adminId,
      items: [{
        orderItemId: fixture.orderItemId,
        quantityReturned: 1,
        quantityToRestock: 0,
      }],
    });

    const product = await pool.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );
    assert.equal(product.rows[0].stock_quantity, 7);

    const returned = await pool.query(
      `SELECT quantity_returned, quantity_to_restock, restocked_at
       FROM refund_items WHERE refund_id = $1`,
      [fixture.refundId]
    );

    assert.equal(returned.rows[0].quantity_returned, 1);
    assert.equal(returned.rows[0].quantity_to_restock, 0);
    assert.equal(returned.rows[0].restocked_at, null);

    const movements = await pool.query(
      "SELECT id FROM inventory_movements WHERE product_id = $1",
      [fixture.productId]
    );
    assert.equal(movements.rows.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("rejects returns exceeding the purchased quantity", async () => {
  const fixture = await createFixture();

  try {
    await assert.rejects(
      recordRefundReturn({
        orderId: fixture.orderId,
        refundId: fixture.refundId,
        adminId: fixture.adminId,
        items: [{
          orderItemId: fixture.orderItemId,
          quantityReturned: 4,
          quantityToRestock: 1,
        }],
      }),
      /RETURN_QUANTITY_EXCEEDED/
    );

    const returned = await pool.query(
      "SELECT id FROM refund_items WHERE refund_id = $1",
      [fixture.refundId]
    );
    assert.equal(returned.rows.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("rejects return recording before the refund is processed", async () => {
  const fixture = await createFixture("pending");

  try {
    await assert.rejects(
      recordRefundReturn({
        orderId: fixture.orderId,
        refundId: fixture.refundId,
        adminId: fixture.adminId,
        items: [{
          orderItemId: fixture.orderItemId,
          quantityReturned: 1,
          quantityToRestock: 1,
        }],
      }),
      /REFUND_NOT_PROCESSED/
    );
  } finally {
    await fixture.cleanup();
  }
});

test("rejects recording the same refund item twice without changing stock", async () => {
  const fixture = await createFixture();

  try {
    const input = {
      orderId: fixture.orderId,
      refundId: fixture.refundId,
      adminId: fixture.adminId,
      items: [{
        orderItemId: fixture.orderItemId,
        quantityReturned: 1,
        quantityToRestock: 1,
      }],
    };

    await recordRefundReturn(input);

    await assert.rejects(
      recordRefundReturn(input),
      /RETURN_ALREADY_RECORDED/
    );

    const product = await pool.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );
    assert.equal(product.rows[0].stock_quantity, 8);

    const movements = await pool.query(
      "SELECT id FROM inventory_movements WHERE product_id = $1",
      [fixture.productId]
    );
    assert.equal(movements.rows.length, 1);
  } finally {
    await fixture.cleanup();
  }
});
