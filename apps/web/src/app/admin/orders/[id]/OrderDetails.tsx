"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  Package,
  UserRound,
  MapPin,
  CreditCard,
  Warehouse,
} from "lucide-react";
import styles from "../orders.module.css";
import RefundsPanel from "./RefundsPanel";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type OrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: string | number;
  subtotal: string | number;
};

type Payment = {
  id: number;
  provider: string;
  reference: string;
  amount: string | number;
  currency: string;
  status: string;
  paid_at: string | null;
  created_at: string;
  authorization_url: string | null;
};

type InventoryReservation = {
  id: number;
  product_id: number;
  quantity: number;
  status: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

type StatusHistory = {
  id: number;
  previous_status: string;
  new_status: string;
  note: string | null;
  created_at: string;
  admin_name: string;
  admin_email: string;
};

type RefundItem = {
  order_item_id: number;
  product_name: string;
  quantity_returned: number;
  quantity_to_restock: number;
  restocked_at: string | null;
};

type RefundHistory = {
  previous_status: string | null;
  new_status: string;
  source: string;
  note: string | null;
  created_at: string;
};

type Refund = {
  id: number;
  payment_id: number;
  amount: string | number;
  currency: string;
  reference: string;
  status: string;
  reason: string;
  requested_by: string;
  requested_by_name: string | null;
  payment_reference: string;
  created_at: string;
  updated_at: string;
  processed_at: string | null;
  items: RefundItem[];
  status_history: RefundHistory[];
};

type Order = {
  id: number;
  customer_id: number;
  order_number: string;
  total_amount: string | number;
  currency: string;
  status: string;
  delivery_address: string | null;
  delivery_instructions: string | null;
  inventory_reserved: boolean;
  paid_payment_id: number | null;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  items: OrderItem[];
  payments: Payment[];
  inventoryReservations: InventoryReservation[];
  statusHistory: StatusHistory[];
  refunds: Refund[];
};

function formatCurrency(amount: number | string, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function formatDate(date: string | null) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getStatusClass(status: string) {
  if (status === "paid" || status === "success" || status === "active") {
    return styles.statusSuccess;
  }

  if (status === "failed" || status === "expired" || status === "cancelled") {
    return styles.statusFailed;
  }

  return styles.statusPending;
}

function formatStatus(status: string) {
  if (!status) return "Unknown";

  return status.charAt(0).toUpperCase() + status.slice(1);
}

type Props = {
  orderId: string;
};

export default function OrderDetails({ orderId }: Props) {
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

const [updatingStatus, setUpdatingStatus] = useState(false);
const [statusNote, setStatusNote] = useState("");
const [statusError, setStatusError] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load order details.");
      }

      setOrder(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

    const advanceOrderStatus = async (
    nextStatus: "processing" | "shipped" | "delivered"
  ) => {
    setUpdatingStatus(true);
    setStatusError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
            note: statusNote,
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update order status.");
      }

      setStatusNote("");
      await loadOrder();
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Unable to update order status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadOrder();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadOrder]);

  if (loading) {
    return (
      <div className={styles.stateMessage}>
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <section className={styles.wrapper}>
        <div className={styles.error}>
          {error || "Order not found."}
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => void loadOrder()}
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className={styles.wrapper}>
      <div className={styles.resultsBar}>
        <div>
          <strong>{order.order_number}</strong>
          <p className={styles.pageDescription}>
            Created {formatDate(order.created_at)}
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => void loadOrder()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className={styles.detailGrid}>
        <section className={styles.detailCard}>
          <h2><UserRound size={18} /> Customer</h2>
          <p><strong>{order.customer_name || "Guest customer"}</strong></p>
          <p>{order.customer_email || "No email provided"}</p>
          <p>{order.customer_phone || "No phone provided"}</p>
        </section>

        <section className={styles.detailCard}>
          <h2><Package size={18} /> Order Summary</h2>
          <p>Total: <strong>{formatCurrency(order.total_amount, order.currency)}</strong></p>
          <p>Order status: <span className={`${styles.statusBadge} ${getStatusClass(order.status)}`}>{formatStatus(order.status)}</span></p>
          <p>Items: {order.items.length}</p>
          <p>Inventory reserved: {order.inventory_reserved ? "Yes" : "No"}</p>

          {order.status !== "pending" && order.status !== "delivered" && (
            <div className={styles.statusControls}>
                <label htmlFor="statusNote">Update note (optional)</label>

                <textarea
                id="statusNote"
                value={statusNote}
                onChange={(event) => setStatusNote(event.target.value)}
                maxLength={500}
                placeholder="Add a fulfilment note..."
                disabled={updatingStatus}
                />

                {statusError && (
                <p className={styles.error}>{statusError}</p>
                )}

                <button
                type="button"
                className={styles.refreshButton}
                disabled={updatingStatus}
                onClick={() =>
                    void advanceOrderStatus(
                    order.status === "paid"
                        ? "processing"
                        : order.status === "processing"
                        ? "shipped"
                        : "delivered"
                    )
                }
                >
                <Package size={15} />
                {updatingStatus
                    ? "Updating..."
                    : order.status === "paid"
                    ? "Start Processing"
                    : order.status === "processing"
                        ? "Mark as Shipped"
                        : "Mark as Delivered"}
                </button>
            </div>
            )}
        </section>

        <section className={styles.detailCard}>
          <h2><MapPin size={18} /> Delivery</h2>
          <p>{order.delivery_address || "No delivery address provided"}</p>
          <p>{order.delivery_instructions || "No delivery instructions"}</p>
        </section>

        <section className={styles.detailCard}>
          <h2><Warehouse size={18} /> Inventory</h2>
          <p>Reservations: {order.inventoryReservations.length}</p>
          <p>Reserved payment ID: {order.paid_payment_id ?? "—"}</p>
        </section>
      </div>

      <section className={styles.detailSection}>
        <h2><Package size={18} /> Ordered Items</h2>

        {order.items.length === 0 ? (
          <div className={styles.stateMessage}>No items found for this order.</div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Product ID</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.product_name}</strong></td>
                    <td>{item.product_id}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unit_price, order.currency)}</td>
                    <td className={styles.amount}>{formatCurrency(item.subtotal, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.detailSection}>
        <h2><CreditCard size={18} /> Payment History</h2>

        {order.payments.length === 0 ? (
          <div className={styles.stateMessage}>No payment attempts recorded.</div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Paid At</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {order.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.provider}</td>
                    <td>{payment.reference}</td>
                    <td>{formatCurrency(payment.amount, payment.currency)}</td>
                    <td>
                      <span className={`${styles.statusBadge} ${getStatusClass(payment.status)}`}>
                        {formatStatus(payment.status)}
                      </span>
                    </td>
                    <td>{formatDate(payment.paid_at)}</td>
                    <td>{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RefundsPanel
        orderId={orderId}
        currency={order.currency}
        items={order.items}
        payments={order.payments}
        refunds={order.refunds || []}
        onRefresh={loadOrder}
        paidPaymentId={order.paid_payment_id}
      />

      <section className={styles.detailSection}>
        <h2><Package size={18} /> Order Status History</h2>

        {order.statusHistory.length === 0 ? (
          <div className={styles.stateMessage}>
            No manual status changes recorded yet.
    </div>
  ) : (
    <div className={styles.statusTimeline}>
      {order.statusHistory.map((entry) => (
        <article key={entry.id} className={styles.timelineEntry}>
          <div className={styles.timelineMarker} />

          <div className={styles.timelineContent}>
            <div className={styles.timelineHeading}>
              <strong>
                {formatStatus(entry.previous_status)} → {formatStatus(entry.new_status)}
              </strong>

              <span>{formatDate(entry.created_at)}</span>
            </div>

            <p>
              Updated by {entry.admin_name || entry.admin_email}
            </p>

            {entry.note && (
              <p className={styles.timelineNote}>{entry.note}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  )}
</section>

      <section className={styles.detailSection}>
        <h2><Warehouse size={18} /> Inventory Reservations</h2>

        {order.inventoryReservations.length === 0 ? (
          <div className={styles.stateMessage}>No inventory reservations recorded.</div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th>Expires At</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {order.inventoryReservations.map((reservation) => (
                  <tr key={reservation.id}>
                    <td>{reservation.product_id}</td>
                    <td>{reservation.quantity}</td>
                    <td>
                      <span className={`${styles.statusBadge} ${getStatusClass(reservation.status)}`}>
                        {formatStatus(reservation.status)}
                      </span>
                    </td>
                    <td>{formatDate(reservation.expires_at)}</td>
                    <td>{formatDate(reservation.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}