
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import {
  reserveInventory,
  consumeInventory,
  releaseInventory,
} from "../src/services/inventory.js";

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

type Fixture = {
  productId: number;
  orderId: string;
};

async function withFixture(
  callback: (
    client: pg.PoolClient,
    fixture: Fixture
  ) => Promise<void>,
  options: {
    stock?: number;
    trackInventory?: boolean;
  } = {}
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const suffix = randomUUID();

    const category = await client.query<{ id: string }>(
      `INSERT INTO categories (name, slug)
       VALUES ($1, $2)
       RETURNING id`,
      [`Test Category ${suffix}`, `test-category-${suffix}`]
    );

    const customer = await client.query<{ id: string }>(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Inventory Test Customer", `${suffix}@example.test`, "08000000000"]
    );

    const product = await client.query<{ id: string }>(
      `INSERT INTO products (
         category_id, sku, name, slug,
         description, price, image_url,
         stock_quantity, track_inventory
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        category.rows[0].id,
        `TEST-${suffix}`,
        "Inventory Test Product",
        `inventory-test-${suffix}`,
        "Temporary product for automated inventory tests",
        1000,
        "/test-image.jpg",
        options.stock ?? 10,
        options.trackInventory ?? true,
      ]
    );

    const order = await client.query<{ id: string }>(
      `INSERT INTO orders (
         customer_id, order_number,
         total_amount, delivery_address
       )
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        customer.rows[0].id,
        `TEST-${suffix}`,
        3000,
        "Test address",
      ]
    );

    await callback(client, {
      productId: Number(product.rows[0].id),
      orderId: order.rows[0].id,
    });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

async function addOrderItem(
  client: pg.PoolClient,
  orderId: string,
  productId: number,
  quantity: number
) {
  await client.query(
    `INSERT INTO order_items (
       order_id, product_id, product_name,
       quantity, unit_price, subtotal
     )
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      orderId,
      String(productId),
      "Inventory Test Product",
      quantity,
      1000,
      quantity * 1000,
    ]
  );
}


async function createSecondProduct(
  client: pg.PoolClient,
  stock: number
): Promise<number> {
  const suffix = randomUUID();

  const category = await client.query<{ id: string }>(
    `INSERT INTO categories (name, slug)
     VALUES ($1, $2)
     RETURNING id`,
    [`Second Test Category ${suffix}`, `second-test-${suffix}`]
  );

  const product = await client.query<{ id: string }>(
    `INSERT INTO products (
       category_id, sku, name, slug,
       description, price, image_url, stock_quantity
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      category.rows[0].id,
      `SECOND-${suffix}`,
      "Second Inventory Test Product",
      `second-inventory-${suffix}`,
      "Second temporary test product",
      1000,
      "/test-image.jpg",
      stock,
    ]
  );

  return Number(product.rows[0].id);
}


after(async () => {
  await pool.end();
});

test("reserves stock without deducting physical stock", async () => {
  await withFixture(async (client, fixture) => {
    const results = await reserveInventory(
      client,
      fixture.orderId,
      [{ productId: fixture.productId, quantity: 3 }]
    );

    assert.equal(results.length, 1);
    assert.equal(results[0].availableStock, 7);

    const product = await client.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );

    assert.equal(product.rows[0].stock_quantity, 10);
  });
});

test("rejects reservations exceeding available stock", async () => {
  await withFixture(
    async (client, fixture) => {
      await assert.rejects(
        reserveInventory(client, fixture.orderId, [
          { productId: fixture.productId, quantity: 6 },
        ]),
        /INSUFFICIENT_STOCK/
      );
    },
    { stock: 5 }
  );
});

test("consumes a reservation and deducts stock after payment", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(
      client,
      fixture.orderId,
      fixture.productId,
      3
    );

    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 3 },
    ]);

    await client.query(
      "UPDATE orders SET inventory_reserved = TRUE WHERE id = $1",
      [fixture.orderId]
    );

    await consumeInventory(
      client,
      fixture.orderId,
      "TEST-PAYMENT-001"
    );

    const product = await client.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );

    assert.equal(product.rows[0].stock_quantity, 7);

    const reservation = await client.query(
      "SELECT status FROM inventory_reservations WHERE order_id = $1",
      [fixture.orderId]
    );

    assert.equal(reservation.rows[0].status, "consumed");

    const movements = await client.query(
      "SELECT quantity_change FROM inventory_movements WHERE product_id = $1",
      [fixture.productId]
    );

    assert.equal(movements.rows.length, 1);
    assert.equal(movements.rows[0].quantity_change, -3);
  });
});

test("does not deduct stock twice when consumption is repeated", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(
      client,
      fixture.orderId,
      fixture.productId,
      3
    );

    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 3 },
    ]);

    await client.query(
      "UPDATE orders SET inventory_reserved = TRUE WHERE id = $1",
      [fixture.orderId]
    );

    await consumeInventory(client, fixture.orderId, "TEST-PAYMENT-002");
    await consumeInventory(client, fixture.orderId, "TEST-PAYMENT-002");

    const product = await client.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );

    assert.equal(product.rows[0].stock_quantity, 7);

    const movements = await client.query(
      "SELECT id FROM inventory_movements WHERE product_id = $1",
      [fixture.productId]
    );

    assert.equal(movements.rows.length, 1);
  });
});

test("releases reservations without deducting stock", async () => {
  await withFixture(async (client, fixture) => {
    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 3 },
    ]);

    await releaseInventory(client, fixture.orderId);

    const reservation = await client.query(
      "SELECT status FROM inventory_reservations WHERE order_id = $1",
      [fixture.orderId]
    );

    assert.equal(reservation.rows[0].status, "released");

    const product = await client.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );

    assert.equal(product.rows[0].stock_quantity, 10);
  });
});

test("skips reservations for products without inventory tracking", async () => {
  await withFixture(
    async (client, fixture) => {
      await addOrderItem(
        client,
        fixture.orderId,
        fixture.productId,
        2
      );

      const results = await reserveInventory(client, fixture.orderId, [
        { productId: fixture.productId, quantity: 2 },
      ]);

      assert.equal(results.length, 0);

      await client.query(
        "UPDATE orders SET inventory_reserved = TRUE WHERE id = $1",
        [fixture.orderId]
      );

      await consumeInventory(client, fixture.orderId, "TEST-PAYMENT-003");

      const product = await client.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [fixture.productId]
      );

      assert.equal(product.rows[0].stock_quantity, 10);
    },
    { trackInventory: false }
  );
});


test("rejects payment consumption when an unpaid order has no reservation", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(client, fixture.orderId, fixture.productId, 2);

    await assert.rejects(
      consumeInventory(client, fixture.orderId, "TEST-NO-RESERVATION"),
      /INVENTORY_RESERVATION_REQUIRED/
    );
  });
});

test("rejects mismatched reservation quantities", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(client, fixture.orderId, fixture.productId, 3);

    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 2 },
    ]);

    await client.query(
      "UPDATE orders SET inventory_reserved = TRUE WHERE id = $1",
      [fixture.orderId]
    );

    await assert.rejects(
      consumeInventory(client, fixture.orderId, "TEST-MISMATCH"),
      /RESERVATION_MISMATCH/
    );
  });
});

test("rejects unexpected reservations", async () => {
  await withFixture(async (client, fixture) => {
    await client.query(
      `INSERT INTO inventory_reservations (
         order_id, product_id, quantity, status, expires_at
       )
       VALUES ($1, $2, 2, 'reserved', NOW() + INTERVAL '30 minutes')`,
      [fixture.orderId, fixture.productId]
    );

    await client.query(
      "UPDATE orders SET inventory_reserved = TRUE WHERE id = $1",
      [fixture.orderId]
    );

    await assert.rejects(
      consumeInventory(client, fixture.orderId, "TEST-UNEXPECTED"),
      /UNEXPECTED_RESERVATION/
    );
  });
});

test("rejects reservations for inactive products", async () => {
  await withFixture(async (client, fixture) => {
    await client.query(
      "UPDATE products SET is_active = FALSE WHERE id = $1",
      [fixture.productId]
    );

    await assert.rejects(
      reserveInventory(client, fixture.orderId, [
        { productId: fixture.productId, quantity: 1 },
      ]),
      /PRODUCT_UNAVAILABLE/
    );
  });
});

test("does not deduct stock retroactively for legacy paid orders", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(client, fixture.orderId, fixture.productId, 3);

    for (const status of ["paid", "processing", "shipped", "delivered"]) {
        await client.query(
            "UPDATE orders SET status = $1 WHERE id = $2",
            [status, fixture.orderId]
        );

        await consumeInventory(
            client,
            fixture.orderId,
            `TEST-LEGACY-${status.toUpperCase()}`
        );
    }

    const product = await client.query(
      "SELECT stock_quantity FROM products WHERE id = $1",
      [fixture.productId]
    );

    assert.equal(product.rows[0].stock_quantity, 10);

    const movements = await client.query(
      "SELECT id FROM inventory_movements WHERE product_id = $1",
      [fixture.productId]
    );

    assert.equal(movements.rows.length, 0);
  });
});


test("rolls back earlier stock deductions when a later product fails", async () => {
  await withFixture(async (client, fixture) => {
    const secondProductId = await createSecondProduct(client, 10);

    await addOrderItem(client, fixture.orderId, fixture.productId, 2);
    await addOrderItem(client, fixture.orderId, secondProductId, 2);

    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 2 },
      { productId: secondProductId, quantity: 2 },
    ]);

    await client.query(
      `UPDATE orders SET inventory_reserved = TRUE WHERE id = $1`,
      [fixture.orderId]
    );

    // Simulate the second product's stock changing after reservation.
    await client.query(
      `UPDATE products SET stock_quantity = 0 WHERE id = $1`,
      [secondProductId]
    );

    // Protect the test data while checking transaction rollback.
    await client.query("SAVEPOINT before_inventory_consumption");

    await assert.rejects(
      consumeInventory(client, fixture.orderId, "rollback-test-payment"),
      /STOCK_CHANGED/
    );

    await client.query("ROLLBACK TO SAVEPOINT before_inventory_consumption");

    const firstProduct = await client.query(
      `SELECT stock_quantity FROM products WHERE id = $1`,
      [fixture.productId]
    );

    const secondProduct = await client.query(
      `SELECT stock_quantity FROM products WHERE id = $1`,
      [secondProductId]
    );

    const movements = await client.query(
      `SELECT id FROM inventory_movements
       WHERE product_id IN ($1, $2)`,
      [fixture.productId, secondProductId]
    );

    assert.equal(Number(firstProduct.rows[0].stock_quantity), 10);
    assert.equal(Number(secondProduct.rows[0].stock_quantity), 0);
    assert.equal(movements.rows.length, 0);
  });
});

test("rejects inventory consumption for a missing order", async () => {
  await withFixture(async (client) => {
  const missingOrderResult = await client.query<{ id: string }>(
  `SELECT (COALESCE(MAX(id), 0) + 1)::text AS id FROM orders`
);

const missingOrderId = missingOrderResult.rows[0].id;

    await assert.rejects(
      consumeInventory(
        client,
        missingOrderId,
        "missing-order-payment"
      ),
      new RegExp(`ORDER_NOT_FOUND:${missingOrderId}`)
    );
  });
});

test("rejects consumption when an order has only released reservations", async () => {
  await withFixture(async (client, fixture) => {
    await addOrderItem(client, fixture.orderId, fixture.productId, 3);

    await reserveInventory(client, fixture.orderId, [
      { productId: fixture.productId, quantity: 3 },
    ]);

    await client.query(
      `UPDATE orders SET inventory_reserved = TRUE WHERE id = $1`,
      [fixture.orderId]
    );

    await releaseInventory(client, fixture.orderId);

    await assert.rejects(
      consumeInventory(client, fixture.orderId, "released-test-payment"),
      /RESERVATION_MISMATCH/
    );

    const product = await client.query(
      `SELECT stock_quantity FROM products WHERE id = $1`,
      [fixture.productId]
    );

    assert.equal(Number(product.rows[0].stock_quantity), 10);
  });
});
