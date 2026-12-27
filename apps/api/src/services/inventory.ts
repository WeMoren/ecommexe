
import type { PoolClient } from "pg";

const RESERVATION_MINUTES = 30;

type InventoryProduct = {
  id: string;
  name: string;
  stock_quantity: number;
  track_inventory: boolean;
};

type ReservationItem = {
  productId: number;
  quantity: number;
};

type ReservationResult = {
  productId: string;
  productName: string;
  availableStock: number;
};

export async function reserveInventory(
  client: PoolClient,
  orderId: string,
  items: ReservationItem[]
): Promise<ReservationResult[]> {
  const results: ReservationResult[] = [];

  // Lock products in ascending ID order to reduce deadlocks.
  const sortedItems = [...items].sort(
    (a, b) => a.productId - b.productId
  );

  for (const item of sortedItems) {
    const productResult = await client.query<InventoryProduct>(
      `SELECT
         id,
         name,
         stock_quantity,
         track_inventory
       FROM products
       WHERE id = $1
         AND is_active = TRUE
       FOR UPDATE`,
      [item.productId]
    );

    if (productResult.rows.length === 0) {
      throw new Error(`PRODUCT_UNAVAILABLE:${item.productId}`);
    }

    const product = productResult.rows[0];

    if (product.track_inventory) {
      const reservedResult = await client.query<{ reserved: number }>(
            `SELECT COALESCE(SUM(quantity), 0)::integer AS reserved
            FROM inventory_reservations
            WHERE product_id = $1
                AND status = 'reserved'`,
            [item.productId]
            );

      const reserved = reservedResult.rows[0].reserved;
      const available = product.stock_quantity - reserved;

      if (available < item.quantity) {
        throw new Error(
          `INSUFFICIENT_STOCK:${product.name}:${Math.max(0, available)}`
        );
      }

      await client.query(
        `INSERT INTO inventory_reservations (
           order_id,
           product_id,
           quantity,
           status,
           expires_at
         )
         VALUES (
           $1,
           $2,
           $3,
           'reserved',
           NOW() + ($4 * INTERVAL '1 minute')
         )`,
        [
          orderId,
          item.productId,
          item.quantity,
          RESERVATION_MINUTES,
        ]
      );

      results.push({
        productId: String(item.productId),
        productName: product.name,
        availableStock: available - item.quantity,
      });
    }
  }

  return results;
}


export async function consumeInventory(
  client: PoolClient,
  orderId: string,
  paymentReference: string
): Promise<void> {
      const orderResult = await client.query<{
    inventory_reserved: boolean;
    status: string;
  }>(
    `SELECT inventory_reserved, status
     FROM orders
     WHERE id = $1
     FOR UPDATE`,
    [orderId]
  );

  if (orderResult.rows.length === 0) {
    throw new Error(`ORDER_NOT_FOUND:${orderId}`);
  }

  const order = orderResult.rows[0];
  // Legacy orders already paid before inventory reservations existed.
  // Never deduct their stock retroactively.
  if (
    !order.inventory_reserved &&
    ["paid", "processing", "shipped", "delivered"].includes(order.status)
  ) {
    return;
  }

  // Unpaid orders must have completed inventory reservations.
  if (!order.inventory_reserved) {
    throw new Error(`INVENTORY_RESERVATION_REQUIRED:${orderId}`);
  }
  // Find the tracked products and quantities belonging to this order.
  const expectedResult = await client.query<{
    product_id: string;
    quantity: number;
  }>(
    `SELECT
       oi.product_id,
       SUM(oi.quantity)::integer AS quantity
     FROM order_items oi
     INNER JOIN products p
       ON p.id::text = oi.product_id
     WHERE oi.order_id = $1
       AND p.track_inventory = TRUE
     GROUP BY oi.product_id
     ORDER BY oi.product_id`,
    [orderId]
  );

  // Lock active and previously consumed reservations.
  // Released reservations are historical records and must be ignored.
  const reservations = await client.query<{
    id: string;
    product_id: string;
    quantity: number;
    status: string;
  }>(
    `SELECT id, product_id, quantity, status
     FROM inventory_reservations
     WHERE order_id = $1
       AND status IN ('reserved', 'consumed')
     ORDER BY product_id
     FOR UPDATE`,
    [orderId]
  );

  // Verify that every tracked order item has its required reservation.
  const expectedQuantities = new Map(
    expectedResult.rows.map((item) => [
      item.product_id,
      item.quantity,
    ])
  );

  const reservedQuantities = new Map<string, number>();

  for (const reservation of reservations.rows) {
    reservedQuantities.set(
      reservation.product_id,
      (reservedQuantities.get(reservation.product_id) ?? 0) +
        reservation.quantity
    );
  }

  for (const [productId, expectedQuantity] of expectedQuantities) {
    const actualQuantity = reservedQuantities.get(productId) ?? 0;

    if (actualQuantity !== expectedQuantity) {
      throw new Error(
        `RESERVATION_MISMATCH:${productId}`
      );
    }
  }

  // Also reject unexpected reservations that do not match tracked items.
  for (const productId of reservedQuantities.keys()) {
    if (!expectedQuantities.has(productId)) {
      throw new Error(
        `UNEXPECTED_RESERVATION:${productId}`
      );
    }
  }

  for (const reservation of reservations.rows) {
    // Already consumed reservations make repeated verification safe.
    if (reservation.status === "consumed") {
      continue;
    }

    const productResult = await client.query<{
      id: string;
      name: string;
      stock_quantity: number;
      track_inventory: boolean;
    }>(
      `SELECT id, name, stock_quantity, track_inventory
       FROM products
       WHERE id = $1
       FOR UPDATE`,
      [reservation.product_id]
    );

    if (productResult.rows.length === 0) {
      throw new Error(
        `PRODUCT_NOT_FOUND:${reservation.product_id}`
      );
    }

    const product = productResult.rows[0];

    if (product.track_inventory) {
      if (product.stock_quantity < reservation.quantity) {
        throw new Error(`STOCK_CHANGED:${product.name}`);
      }

      const newStock =
        product.stock_quantity - reservation.quantity;

      await client.query(
        `UPDATE products
         SET stock_quantity = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [newStock, reservation.product_id]
      );

      await client.query(
        `INSERT INTO inventory_movements (
           product_id,
           movement_type,
           quantity_change,
           previous_stock,
           new_stock,
           reason,
           reference
         )
         VALUES ($1, 'sale', $2, $3, $4, $5, $6)`,
        [
          reservation.product_id,
          -reservation.quantity,
          product.stock_quantity,
          newStock,
          `Payment completed for order ${orderId}`,
          paymentReference,
        ]
      );
    }

    await client.query(
      `UPDATE inventory_reservations
       SET status = 'consumed',
           updated_at = NOW()
       WHERE id = $1`,
      [reservation.id]
    );
  }
}


export async function releaseInventory(
  client: PoolClient,
  orderId: string
): Promise<void> {
  await client.query(
    `UPDATE inventory_reservations
     SET status = 'released',
         updated_at = NOW()
     WHERE order_id = $1
       AND status = 'reserved'`,
    [orderId]
  );
}
