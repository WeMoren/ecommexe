
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CreditCard,
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";
import styles from "./payments.module.css";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Payment = {
  id: number;
  order_id: number;
  provider: string;
  reference: string;
  amount: string | number;
  currency: string;
  status: "pending" | "success" | "failed";
  paid_at: string | null;
  created_at: string;
  order_number: string;
  order_status: string;
  customer_name: string;
  customer_email: string;
  refund_count: number;
  refunded_amount: string | number;
  latest_refund_status: string | null;
};

type Summary = {
  total: number;
  successful: number;
  pending: number;
  failed: number;
  successful_amount: string | number;
};

function formatCurrency(amount: number | string, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency.trim(),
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

function formatStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function getStatusClass(status: string) {
  if (status === "success" || status === "processed") {
    return styles.statusSuccess;
  }

  if (status === "failed" || status === "needs-attention") {
    return styles.statusFailed;
  }

  return styles.statusPending;
}

export default function PaymentsManagement() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    successful: 0,
    pending: 0,
    failed: 0,
    successful_amount: 0,
  });

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        search,
        status,
      });

      const response = await fetch(
        `${API_URL}/api/admin/payments?${params.toString()}`,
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
        throw new Error(result.message || "Unable to load payments.");
      }

      setPayments(result.data?.payments ?? []);
      setSummary(result.data?.summary ?? {
        total: 0,
        successful: 0,
        pending: 0,
        failed: 0,
        successful_amount: 0,
      });
      setTotal(result.data?.pagination?.total ?? 0);
      setTotalPages(
        Math.max(1, result.data?.pagination?.totalPages ?? 1)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load payments."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadPayments();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadPayments]);

  return (
    <section className={styles.wrapper}>
      <div className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <div className={styles.summaryIcon}>
            <CreditCard size={19} />
          </div>
          <span className={styles.summaryLabel}>Total transactions</span>
          <strong>{summary.total.toLocaleString("en-NG")}</strong>
          <span className={styles.summaryHint}>All payment attempts</span>
        </article>

        <article className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.successIcon}`}>
            <CheckCircle2 size={19} />
          </div>
          <span className={styles.summaryLabel}>Successful payments</span>
          <strong>{summary.successful.toLocaleString("en-NG")}</strong>
          <span className={styles.summaryHint}>
            {formatCurrency(summary.successful_amount)}
          </span>
        </article>

        <article className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.pendingIcon}`}>
            <Clock3 size={19} />
          </div>
          <span className={styles.summaryLabel}>Pending payments</span>
          <strong>{summary.pending.toLocaleString("en-NG")}</strong>
          <span className={styles.summaryHint}>Awaiting confirmation</span>
        </article>

        <article className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.failedIcon}`}>
            <XCircle size={19} />
          </div>
          <span className={styles.summaryLabel}>Failed payments</span>
          <strong>{summary.failed.toLocaleString("en-NG")}</strong>
          <span className={styles.summaryHint}>Unsuccessful attempts</span>
        </article>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <label className={styles.searchBox}>
            <Search size={17} />
            <input
              type="search"
              placeholder="Search reference, order or customer..."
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
          {total} {total === 1 ? "transaction" : "transactions"}
        </span>

        <button
          className={styles.refreshButton}
          onClick={() => void loadPayments()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.stateMessage}>Loading payments...</div>
        ) : payments.length === 0 ? (
          <div className={styles.stateMessage}>
            No payment transactions found. Try changing your search or filter.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Customer</th>
                <th>Order</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Refunds</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <div className={styles.primaryCell}>
                      <strong>{payment.reference}</strong>
                      <span>
                        {payment.provider.toUpperCase()}
                      </span>
                    </div>
                  </td>

                  <td>
                    <div className={styles.primaryCell}>
                      <strong>{payment.customer_name}</strong>
                      <span>{payment.customer_email}</span>
                    </div>
                  </td>

                  <td>
                    <Link
                      href={`/admin/orders/${payment.order_id}`}
                      className={styles.orderLink}
                    >
                      {payment.order_number}
                    </Link>
                  </td>

                  <td className={styles.dateCell}>
                    {formatDate(payment.created_at)}
                  </td>

                  <td className={styles.amountCell}>
                    {formatCurrency(payment.amount, payment.currency)}
                  </td>

                  <td>
                    {Number(payment.refund_count) > 0 ? (
                      <div className={styles.primaryCell}>
                        <strong>
                          {formatCurrency(
                            payment.refunded_amount,
                            payment.currency
                          )}
                        </strong>
                        <span>
                          {payment.refund_count} processed{" "}
                          {payment.refund_count === 1 ? "refund" : "refunds"}
                        </span>
                        {payment.latest_refund_status &&
                          payment.latest_refund_status !== "processed" && (
                            <span
                              className={`${styles.status} ${getStatusClass(
                                payment.latest_refund_status
                              )}`}
                            >
                              Latest: {formatStatus(payment.latest_refund_status)}
                            </span>
                          )}
                      </div>
                    ) : (
                      <span className={styles.muted}>No refunds</span>
                    )}
                  </td>

                  <td>
                    <span
                      className={`${styles.status} ${getStatusClass(payment.status)}`}
                    >
                      {formatStatus(payment.status)}
                    </span>
                  </td>

                  <td>
                    <Link
                      href={`/admin/orders/${payment.order_id}`}
                      className={styles.viewLink}
                      aria-label={`View order ${payment.order_number}`}
                    >
                      View order
                      <ExternalLink size={14} />
                    </Link>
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
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
            Previous
          </button>

          <button
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page >= totalPages || loading}
            aria-label="Next page"
          >
            Next
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
