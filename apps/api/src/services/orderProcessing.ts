import type { PoolClient } from "pg";

export const ORDER_FULFILMENT_TRANSITIONS = {
  paid: "processing",
  processing: "shipped",
  shipped: "delivered",
} as const;

export type FulfilmentStatus =
  keyof typeof ORDER_FULFILMENT_TRANSITIONS;

export type NextFulfilmentStatus =
  (typeof ORDER_FULFILMENT_TRANSITIONS)[FulfilmentStatus];

type OrderStatusRecord = {
  id: string;
  status: string;
};

type StatusHistoryRecord = {
  id: string;
  order_id: string;
  previous_status: string;
  new_status: string;
  changed_by: string;
  note: string | null;
  created_at: Date;
};

export async function updateOrderStatus(
  client: PoolClient,
  orderId: string,
  nextStatus: NextFulfilmentStatus,
  adminId: string,
  note?: string
): Promise<StatusHistoryRecord> {
  const orderResult = await client.query<OrderStatusRecord>(
    `SELECT id, status
     FROM orders
     WHERE id = $1
     FOR UPDATE`,
    [orderId]
  );

  if (orderResult.rows.length === 0) {
    throw new Error(`ORDER_NOT_FOUND:${orderId}`);
  }

  const order = orderResult.rows[0];

  const expectedNextStatus =
    ORDER_FULFILMENT_TRANSITIONS[
      order.status as FulfilmentStatus
    ];

  if (!expectedNextStatus) {
    throw new Error(`ORDER_STATUS_NOT_PROCESSABLE:${order.status}`);
  }

  if (expectedNextStatus !== nextStatus) {
    throw new Error(
      `INVALID_ORDER_TRANSITION:${order.status}:${nextStatus}`
    );
  }

  await client.query(
    `UPDATE orders
     SET status = $1,
         updated_at = NOW()
     WHERE id = $2`,
    [nextStatus, orderId]
  );

  const historyResult = await client.query<StatusHistoryRecord>(
    `INSERT INTO order_status_history (
       order_id,
       previous_status,
       new_status,
       changed_by,
       note
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING
       id,
       order_id,
       previous_status,
       new_status,
       changed_by,
       note,
       created_at`,
    [
      orderId,
      order.status,
      nextStatus,
      adminId,
      note?.trim() || null,
    ]
  );

  return historyResult.rows[0];
}