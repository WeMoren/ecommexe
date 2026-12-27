
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import styles from "./orders.module.css";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Order = {
  id: number;
  order_number: string;
  total_amount: string | number;
  currency: string;
  status: "pending" | "paid";
  inventory_reserved: boolean;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  item_count: number;
  payment_status: string;
  payment_reference: string | null;
  payment_provider: string | null;
  paid_at: string | null;
};

function formatCurrency(amount: number | string, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getStatusClass(status: string) {
  if (status === "paid" || status === "success") return styles.statusSuccess;
  if (status === "failed") return styles.statusFailed;
  return styles.statusPending;
}

function formatStatus(status: string) {
  if (status === "unpaid") return "Unpaid";

  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function OrdersManagement() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        search,
        status,
        paymentStatus,
      });

      const response = await fetch(
        `${API_URL}/api/admin/orders?${params.toString()}`,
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
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(result.data || []);
      setTotal(result.pagination?.total || 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadOrders]);

  return (
    <section className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <label className={styles.searchBox}>
            <Search size={17} />
            <input
              type="search"
              placeholder="Search order number or customer..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by order status"
          >
            <option value="all">All order statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
          >
            <option value="all">All payment statuses</option>
            <option value="pending">Pending</option>
            <option value="success">Successful</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <div className={styles.resultsBar}>
        <span>
          {total} {total === 1 ? "order" : "orders"}
        </span>

        <button
          className={styles.refreshButton}
          onClick={() => void loadOrders()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.stateMessage}>Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className={styles.stateMessage}>
            No orders found. Try changing your search or filters.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Order status</th>
                <th>Payment</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong className={styles.orderNumber}>
                      {order.order_number}
                    </strong>
                  </td>

                  <td>
                    <div className={styles.customer}>
                      <strong>{order.customer_name || "Guest customer"}</strong>
                      <span>{order.customer_email || order.customer_phone || "—"}</span>
                    </div>
                  </td>

                  <td className={styles.dateCell}>
                    {formatDate(order.created_at)}
                  </td>

                  <td>{order.item_count}</td>

                  <td className={styles.amount}>
                    {formatCurrency(order.total_amount, order.currency)}
                  </td>

                  <td>
                    <span className={`${styles.statusBadge} ${getStatusClass(order.status)}`}>
                      {formatStatus(order.status)}
                    </span>
                  </td>

                  <td>
                    <span className={`${styles.statusBadge} ${getStatusClass(order.payment_status)}`}>
                      {formatStatus(order.payment_status)}
                    </span>
                  </td>

                  <td>
                    <button
                      className={styles.viewButton}
                      onClick={() => router.push(`/admin/orders/${order.id}`)}
                      title="View order details"
                      aria-label={`View order ${order.order_number}`}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className={styles.pagination}>
        <span>
          Page {page} of {totalPages}
        </span>

        <div>
          <button
            className={styles.paginationButton}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            className={styles.paginationButton}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages || loading}
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
