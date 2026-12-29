import pool from "../config/database.js";

export type RefundReturnItem = {
  orderItemId: string;
  quantityReturned: number;
  quantityToRestock: number;
};

export async function recordRefundReturn(input: {
  orderId: string;
  refundId: string;
  adminId: string;
  items: RefundReturnItem[];
}): Promise<void> {
  const { orderId, refundId, adminId, items } = input;

  if (
    !items.length ||
    items.length > 100 ||
    new Set(items.map((item) => item.orderItemId)).size !== items.length ||
    items.some(
      (item) =>
        !/^\d+$/.test(item.orderItemId) ||
        !Number.isSafeInteger(item.quantityReturned) ||
        item.quantityReturned <= 0 ||
        !Number.isSafeInteger(item.quantityToRestock) ||
        item.quantityToRestock < 0 ||
        item.quantityToRestock > item.quantityReturned
    )
  ) {
    throw new Error("INVALID_RETURN_INPUT");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const refundResult = await client.query<{
      id: string;
      status: string;
      payment_id: string;
      paid_payment_id: string | null;
      inventory_reserved: boolean;
      reference: string;
    }>(
      `SELECT
         r.id,
         r.status,
         r.payment_id,
         o.paid_payment_id,
         o.inventory_reserved,
         r.reference
       FROM refunds r
       JOIN payments p ON p.id = r.payment_id
       JOIN orders o ON o.id = p.order_id
       WHERE r.id = $1
         AND o.id = $2
       FOR UPDATE OF r, o`,
      [refundId, orderId]
    );

    if (!refundResult.rows.length) {
      throw new Error("REFUND_NOT_FOUND");
    }

    const refund = refundResult.rows[0];

    if (refund.status !== "processed") {
      throw new Error("REFUND_NOT_PROCESSED");
    }

    if (refund.paid_payment_id !== refund.payment_id) {
      throw new Error("REFUND_NOT_PRIMARY_PAYMENT");
    }

    if (!refund.inventory_reserved) {
      throw new Error("INVENTORY_NOT_CONSUMED");
    }

    for (const item of items) {
      const orderItemResult = await client.query<{
        id: string;
        product_id: string;
        quantity: number;
      }>(
        `SELECT id, product_id, quantity
         FROM order_items
         WHERE id = $1 AND order_id = $2
         FOR UPDATE`,
        [item.orderItemId, orderId]
      );

      if (!orderItemResult.rows.length) {
        throw new Error("ORDER_ITEM_NOT_FOUND");
      }

      const orderItem = orderItemResult.rows[0];

      const returnedResult = await client.query<{ quantity: number }>(
        `SELECT COALESCE(SUM(ri.quantity_returned), 0)::integer AS quantity
         FROM refund_items ri
         JOIN refunds r ON r.id = ri.refund_id
         JOIN payments p ON p.id = r.payment_id
         WHERE ri.order_item_id = $1
           AND p.order_id = $2`,
        [item.orderItemId, orderId]
      );

      const previouslyReturned = returnedResult.rows[0].quantity;

      if (
        previouslyReturned + item.quantityReturned >
        orderItem.quantity
      ) {
        throw new Error("RETURN_QUANTITY_EXCEEDED");
      }

      const productResult = await client.query<{
        id: string;
        name: string;
        stock_quantity: number;
        track_inventory: boolean;
      }>(
        `SELECT id, name, stock_quantity, track_inventory
         FROM products
         WHERE id::text = $1
         FOR UPDATE`,
        [orderItem.product_id]
      );

      if (!productResult.rows.length) {
        throw new Error("RETURN_PRODUCT_NOT_FOUND");
      }

      const product = productResult.rows[0];

      if (item.quantityToRestock > 0) {
  const reservationResult = await client.query<{ quantity: number }>(
    `SELECT quantity
     FROM inventory_reservations
     WHERE order_id = $1
       AND product_id = $2
       AND status = 'consumed'
     FOR UPDATE`,
    [orderId, product.id]
  );

  if (
    !reservationResult.rows.length ||
    reservationResult.rows[0].quantity !== orderItem.quantity
  ) {
    throw new Error("INVENTORY_NOT_CONSUMED");
  }
}

      if (item.quantityToRestock > 0 && !product.track_inventory) {
        throw new Error("PRODUCT_INVENTORY_NOT_TRACKED");
      }

      const existing = await client.query(
        `SELECT id
         FROM refund_items
         WHERE refund_id = $1 AND order_item_id = $2`,
        [refundId, item.orderItemId]
      );

      if (existing.rows.length) {
        throw new Error("RETURN_ALREADY_RECORDED");
      }

      await client.query(
        `INSERT INTO refund_items (
           refund_id,
           order_item_id,
           quantity_returned,
           quantity_to_restock,
           restocked_at,
           returned_by
         )
         VALUES ($1, $2, $3, $4, CASE WHEN $4 > 0 THEN NOW() ELSE NULL END, $5)`,
        [
          refundId,
          item.orderItemId,
          item.quantityReturned,
          item.quantityToRestock,
          adminId,
        ]
      );

      if (item.quantityToRestock > 0) {
        const newStock =
          product.stock_quantity + item.quantityToRestock;

        await client.query(
          `UPDATE products
           SET stock_quantity = $1,
               updated_at = NOW()
           WHERE id = $2`,
          [newStock, product.id]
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
           VALUES ($1, 'return', $2, $3, $4, $5, $6)`,
          [
            product.id,
            item.quantityToRestock,
            product.stock_quantity,
            newStock,
            `Returned goods restocked for order ${orderId}`,
            refund.reference,
          ]
        );
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
