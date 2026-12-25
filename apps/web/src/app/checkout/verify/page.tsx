
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, LoaderCircle } from "lucide-react";

import { useCart } from "../../../components/CartProvider";
import styles from "../checkout.module.css";

type VerificationResult = {
  success: boolean;
  message: string;
  order?: {
    orderNumber: string;
    status: string;
  };
};

export default function PaymentVerificationPage() {
  const { clearCart } = useCart();

  const [status, setStatus] = useState<
    "verifying" | "success" | "failed"
  >("verifying");

  const [message, setMessage] = useState(
    "Please wait while we verify your payment."
  );

  const [orderNumber, setOrderNumber] = useState("");

  const verificationStarted = useRef(false);

  useEffect(() => {
    if (verificationStarted.current) return;

    verificationStarted.current = true;

    async function verifyPayment() {
      const params = new URLSearchParams(window.location.search);
      const reference = params.get("reference");

      if (!reference) {
        setStatus("failed");
        setMessage("Payment reference was not found.");
        return;
      }

      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "http://localhost:5000";

        const response = await fetch(
          `${apiUrl}/api/payments/verify?reference=${encodeURIComponent(reference)}`
        );

        const result =
          (await response.json()) as VerificationResult;

        if (!response.ok || !result.success || !result.order) {
          setStatus("failed");
          setMessage(
            result.message ||
              "We couldn't verify your payment. Please contact support."
          );
          return;
        }

        clearCart();

        setOrderNumber(result.order.orderNumber);
        setMessage(result.message);
        setStatus("success");
      } catch {
        setStatus("failed");
        setMessage(
          "We couldn't connect to the payment verification service. Please try again."
        );
      }
    }

    void verifyPayment();
  }, [clearCart]);

  return (
    <main className={styles.page}>
      <section className={styles.confirmation}>
        {status === "verifying" && (
          <>
            <LoaderCircle size={58} className="animate-spin" />
            <h1>Verifying Payment</h1>
            <p>{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 size={58} />
            <h1>Payment Successful!</h1>
            <p>{message}</p>

            {orderNumber && (
              <p>
                Order Number: <strong>{orderNumber}</strong>
              </p>
            )}

            <p>Your order has been confirmed.</p>

            <Link
              href="/products"
              className={styles.primaryButton}
            >
              Continue Shopping
            </Link>
          </>
        )}

        {status === "failed" && (
          <>
            <XCircle size={58} />
            <h1>Payment Not Confirmed</h1>
            <p>{message}</p>
            <p>
              If money was deducted, please contact our support
              team with your payment reference.
            </p>

            <Link
              href="/products"
              className={styles.primaryButton}
            >
              Return to Shopping
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
