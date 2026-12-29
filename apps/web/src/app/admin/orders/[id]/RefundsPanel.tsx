"use client";

import { useState } from "react";
import {
  CreditCard,
  RotateCcw,
  Wallet,
  Clock,
} from "lucide-react";
import { useRouter } from "next/navigation";
import styles from "../orders.module.css";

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

type Props = {
  orderId: string;
  currency: string;
  items: OrderItem[];
  payments: Payment[];
  refunds: Refund[];
  onRefresh: () => Promise<void>;
  paidPaymentId: number | string | null;
};

type ReturnDraft = {
  returned: string;
  restock: string;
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

function formatStatus(status: string) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusClass(status: string) {
  if (status === "processed" || status === "success") {
    return styles.statusSuccess;
  }

  if (status === "failed") {
    return styles.statusFailed;
  }

  return styles.statusPending;
}

export default function RefundsPanel({
  orderId,
  currency,
  items,
  payments,
  refunds,
  paidPaymentId,
  onRefresh,
}: Props) {
  const router = useRouter();

  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [refundError, setRefundError] = useState("");
  const [refundMessage, setRefundMessage] = useState("");

  const [returnDrafts, setReturnDrafts] = useState<
    Record<string, ReturnDraft>
  >({});

  const [submittingReturn, setSubmittingReturn] = useState<string | null>(
    null
  );

  const [returnError, setReturnError] = useState("");
  const [returnMessage, setReturnMessage] = useState("");

  const eligiblePayments = payments.filter(
    (payment) =>
      payment.status === "success" &&
      payment.provider === "paystack" &&
      payment.currency === "NGN"
  );

  function getRefundableBalance(payment: Payment) {
    const alreadyRefunded = refunds
      .filter(
        (refund) =>
          String(refund.payment_id) === String(payment.id) &&
          refund.status !== "failed"
      )
      .reduce((total, refund) => total + Number(refund.amount), 0);

    return Math.max(0, Number(payment.amount) - alreadyRefunded);
  }

  const selectedPayment =
    eligiblePayments.find(
      (payment) => String(payment.id) === paymentId
    ) || eligiblePayments[0];

  const refundableBalance = selectedPayment
    ? getRefundableBalance(selectedPayment)
    : 0;

  async function createRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setRefundError("");
    setRefundMessage("");

    if (!selectedPayment) {
      setRefundError("No eligible successful Paystack payment was found.");
      return;
    }

    const refundAmount = Number(amount);

    if (
      !Number.isFinite(refundAmount) ||
      refundAmount <= 0 ||
      refundAmount > refundableBalance
    ) {
      setRefundError("Enter a valid amount within the remaining refundable balance.");
      return;
    }

    if (
      Math.abs(refundAmount * 100 - Math.round(refundAmount * 100)) >
      0.000001
    ) {
      setRefundError("Refund amount cannot have more than two decimal places.");
      return;
    }

    if (!reason.trim() || reason.length > 2000) {
      setRefundError("Enter a reason of up to 2,000 characters.");
      return;
    }

    setSubmittingRefund(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${encodeURIComponent(orderId)}/refunds`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            paymentId: String(selectedPayment.id),
            amount: refundAmount,
            reason: reason.trim(),
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to create refund.");
      }

      setAmount("");
      setReason("");
      setRefundMessage(
        "Refund request submitted. Its status has been refreshed below."
      );

      await onRefresh();
    } catch (error) {
      setRefundError(
        error instanceof Error
          ? error.message
          : "Unable to create refund."
      );
    } finally {
      setSubmittingRefund(false);
    }
  }

  function updateReturnDraft(
    refundId: number,
    itemId: number,
    field: keyof ReturnDraft,
    value: string
  ) {
    const key = `${refundId}:${itemId}`;

    setReturnDrafts((current) => ({
      ...current,
      [key]: {
        returned: current[key]?.returned ?? "",
        restock: current[key]?.restock ?? "",
        [field]: value,
      },
    }));
  }

  function getPreviouslyReturned(itemId: number) {
    return refunds.reduce((total, refund) => {
      return (
        total +
        refund.items.reduce(
          (sum, item) =>
            sum + (Number(item.order_item_id) === itemId
              ? item.quantity_returned
              : 0),
          0
        )
      );
    }, 0);
  }

  async function recordReturn(
    event: React.FormEvent<HTMLFormElement>,
    refund: Refund
  ) {
    event.preventDefault();

    setReturnError("");
    setReturnMessage("");

    const returnItems = items
      .map((item) => {
        const draft = returnDrafts[`${refund.id}:${item.id}`];

        const quantityReturned = Number(draft?.returned || 0);
        const quantityToRestock = Number(draft?.restock || 0);

        if (quantityReturned === 0) return null;

        return {
          orderItemId: String(item.id),
          quantityReturned,
          quantityToRestock,
        };
      })
      .filter((item) => item !== null);

    if (returnItems.length === 0) {
      setReturnError("Enter at least one returned item quantity.");
      return;
    }

    for (const item of returnItems) {
      const orderItem = items.find(
        (candidate) => String(candidate.id) === item.orderItemId
      );

      if (!orderItem) continue;

      const available =
        orderItem.quantity - getPreviouslyReturned(orderItem.id);

      if (
        !Number.isSafeInteger(item.quantityReturned) ||
        item.quantityReturned <= 0 ||
        item.quantityReturned > available ||
        !Number.isSafeInteger(item.quantityToRestock) ||
        item.quantityToRestock < 0 ||
        item.quantityToRestock > item.quantityReturned
      ) {
        setReturnError(
          `Check the return quantities for ${orderItem.product_name}.`
        );
        return;
      }
    }

    setSubmittingReturn(String(refund.id));

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${encodeURIComponent(orderId)}/refunds/${refund.id}/returns`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: returnItems,
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to record returned items.");
      }

      setReturnDrafts((current) => {
        const next = { ...current };

        for (const item of returnItems) {
          delete next[`${refund.id}:${item.orderItemId}`];
        }

        return next;
      });

      setReturnMessage("Returned goods recorded successfully.");
      await onRefresh();
    } catch (error) {
      setReturnError(
        error instanceof Error
          ? error.message
          : "Unable to record returned items."
      );
    } finally {
      setSubmittingReturn(null);
    }
  }

  return (
    <>
      <section className={styles.detailSection}>
        <h2>
          <Wallet size={18} />
          Refund Management
        </h2>

        <div className={styles.refundSummary}>
          <div>
            <span>Refund records</span>
            <strong>{refunds.length}</strong>
          </div>

          <div>
            <span>Processed refunds</span>
            <strong>
              {refunds.filter((refund) => refund.status === "processed").length}
            </strong>
          </div>

          <div>
            <span>Total processed</span>
            <strong>
              {formatCurrency(
                refunds
                  .filter((refund) => refund.status === "processed")
                  .reduce(
                    (total, refund) => total + Number(refund.amount),
                    0
                  ),
                currency
              )}
            </strong>
          </div>
        </div>

        <form className={styles.refundForm} onSubmit={createRefund}>
          <h3>Initiate a refund</h3>

          {eligiblePayments.length === 0 ? (
            <p className={styles.mutedText}>
              No successful Paystack NGN payment is eligible for a refund.
            </p>
          ) : (
            <>
              <div className={styles.refundFormGrid}>
                <div className={styles.refundField}>
                  <label htmlFor="refundPayment">Payment</label>

                  <select
                    id="refundPayment"
                    value={selectedPayment ? String(selectedPayment.id) : ""}
                    onChange={(event) => setPaymentId(event.target.value)}
                    disabled={submittingRefund}
                  >
                    {eligiblePayments.map((payment) => (
                      <option key={payment.id} value={payment.id}>
                        {payment.reference} —{" "}
                        {formatCurrency(payment.amount, payment.currency)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.refundField}>
                  <label htmlFor="refundAmount">Refund amount ({currency})</label>

                  <input
                    id="refundAmount"
                    type="number"
                    min="0.01"
                    max={refundableBalance}
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter refund amount"
                    disabled={submittingRefund || refundableBalance <= 0}
                    required
                  />

                  <small>
                    Remaining refundable balance:{" "}
                    {formatCurrency(refundableBalance, currency)}
                  </small>
                </div>
              </div>

              <div className={styles.refundField}>
                <label htmlFor="refundReason">Reason for refund</label>

                <textarea
                  id="refundReason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={2000}
                  placeholder="Explain why this refund is being issued..."
                  disabled={submittingRefund}
                  required
                />

                <small>{reason.length}/2000 characters</small>
              </div>

              {refundError && (
                <p className={styles.error}>{refundError}</p>
              )}

              {refundMessage && (
                <p className={styles.successMessage}>{refundMessage}</p>
              )}

              <button
                type="submit"
                className={styles.refundButton}
                disabled={
                  submittingRefund ||
                  !selectedPayment ||
                  refundableBalance <= 0
                }
              >
                <CreditCard size={15} />
                {submittingRefund ? "Submitting refund..." : "Submit refund"}
              </button>
            </>
          )}
        </form>

        <h3 className={styles.refundSubheading}>Refund records</h3>

        {refunds.length === 0 ? (
          <div className={styles.stateMessage}>
            No refunds have been requested for this order.
          </div>
        ) : (
          <div className={styles.refundList}>
            {refunds.map((refund) => (
              <article key={refund.id} className={styles.refundCard}>
                <div className={styles.refundCardHeader}>
                  <div>
                    <strong>{refund.reference}</strong>
                    <p>{formatDate(refund.created_at)}</p>
                  </div>

                  <span
                    className={`${styles.statusBadge} ${getStatusClass(refund.status)}`}
                  >
                    {formatStatus(refund.status)}
                  </span>
                </div>

                <div className={styles.refundDetails}>
                  <div>
                    <span>Refund amount</span>
                    <strong>
                      {formatCurrency(refund.amount, refund.currency)}
                    </strong>
                  </div>

                  <div>
                    <span>Payment reference</span>
                    <strong>{refund.payment_reference}</strong>
                  </div>

                  <div>
                    <span>Requested by</span>
                    <strong>{refund.requested_by_name || "Admin"}</strong>
                  </div>

                  <div>
                    <span>Processed at</span>
                    <strong>{formatDate(refund.processed_at)}</strong>
                  </div>
                </div>

                <p className={styles.refundReason}>
                  <strong>Reason:</strong> {refund.reason}
                </p>

                {refund.items.length > 0 && (
                  <div className={styles.returnRecorded}>
                    <h4>Recorded returned items</h4>

                    {refund.items.map((item) => (
                      <div
                        key={item.order_item_id}
                        className={styles.returnRecordedItem}
                      >
                        <span>{item.product_name}</span>
                        <span>
                          Returned: {item.quantity_returned}
                        </span>
                        <span>
                          Restocked: {item.quantity_to_restock}
                        </span>
                        <span>
                          {formatDate(item.restocked_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {refund.status === "processed" &&
                    paidPaymentId !== null &&
                    String(refund.payment_id) === String(paidPaymentId) &&
                    items.some(
                    (item) =>
                      item.quantity > getPreviouslyReturned(item.id) &&
                      !refund.items.some(
                        (returned) =>
                          Number(returned.order_item_id) === item.id
                      )
                  ) && (
                    <form
                      className={styles.returnForm}
                      onSubmit={(event) => void recordReturn(event, refund)}
                    >
                      <h4>
                        <RotateCcw size={15} />
                        Record returned goods
                      </h4>

                      <p className={styles.mutedText}>
                        Enter the quantities physically received. Choose how
                        many should be returned to available stock.
                      </p>

                      {items.map((item) => {
                        const alreadyReturned = getPreviouslyReturned(item.id);
                        const available = item.quantity - alreadyReturned;

                        const previouslyRecordedForRefund =
                          refund.items.some(
                            (returned) =>
                              Number(returned.order_item_id) === item.id
                          );

                        if (available <= 0 || previouslyRecordedForRefund) {
                          return null;
                        }

                        const draft =
                          returnDrafts[`${refund.id}:${item.id}`];

                        return (
                          <div
                            key={item.id}
                            className={styles.returnItemRow}
                          >
                            <div className={styles.returnProduct}>
                              <strong>{item.product_name}</strong>
                              <small>
                                {available} of {item.quantity} remaining
                                to be returned
                              </small>
                            </div>

                            <div className={styles.returnQuantity}>
                              <label
                                htmlFor={`returned-${refund.id}-${item.id}`}
                              >
                                Returned
                              </label>

                              <input
                                id={`returned-${refund.id}-${item.id}`}
                                type="number"
                                min="0"
                                max={available}
                                step="1"
                                value={draft?.returned ?? ""}
                                onChange={(event) =>
                                  updateReturnDraft(
                                    refund.id,
                                    item.id,
                                    "returned",
                                    event.target.value
                                  )
                                }
                                disabled={submittingReturn !== null}
                              />
                            </div>

                            <div className={styles.returnQuantity}>
                              <label
                                htmlFor={`restock-${refund.id}-${item.id}`}
                              >
                                Restock
                              </label>

                              <input
                                id={`restock-${refund.id}-${item.id}`}
                                type="number"
                                min="0"
                                max={Number(draft?.returned || 0)}
                                step="1"
                                value={draft?.restock ?? ""}
                                onChange={(event) =>
                                  updateReturnDraft(
                                    refund.id,
                                    item.id,
                                    "restock",
                                    event.target.value
                                  )
                                }
                                disabled={submittingReturn !== null}
                              />
                            </div>
                          </div>
                        );
                      })}

                      {returnError && (
                        <p className={styles.error}>{returnError}</p>
                      )}

                      {returnMessage && (
                        <p className={styles.successMessage}>
                          {returnMessage}
                        </p>
                      )}

                      <button
                        type="submit"
                        className={styles.refundButton}
                        disabled={submittingReturn !== null}
                      >
                        <RotateCcw size={15} />
                        {submittingReturn === String(refund.id)
                          ? "Recording return..."
                          : "Record returned items"}
                      </button>
                    </form>
                  )}

                {refund.status_history.length > 0 && (
                  <div className={styles.refundHistory}>
                    <h4>
                      <Clock size={15} />
                      Refund status history
                    </h4>

                    {refund.status_history.map((entry, index) => (
                      <div
                        key={`${refund.id}-${index}`}
                        className={styles.refundHistoryEntry}
                      >
                        <div>
                          <strong>
                            {entry.previous_status
                              ? `${formatStatus(entry.previous_status)} → `
                              : ""}
                            {formatStatus(entry.new_status)}
                          </strong>
                          <span>{formatDate(entry.created_at)}</span>
                        </div>

                        {entry.note && <p>{entry.note}</p>}
                        <small>Source: {entry.source}</small>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}