
"use client";

import {useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  CreditCard,
} from "lucide-react";

import { useCart } from "../../components/CartProvider";
import styles from "./checkout.module.css";

type OrderResponse = {
  success: boolean;
  message: string;
  payment?: {
    reference: string;
    authorizationUrl: string;
  };
};

export default function CheckoutPage() {
  const { cart, cartCount, cartTotal } = useCart();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setIsSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    const orderData = {
      customer: {
        fullName: formData.get("fullName"),
        email: formData.get("email"),
        phone: formData.get("phone"),
      },
      delivery: {
        street: formData.get("address"),
        city: formData.get("city"),
        state: formData.get("state"),
        instructions: formData.get("instructions"),
      },
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
    };
     const checkoutPayload = JSON.stringify(orderData);
const savedCheckout = sessionStorage.getItem(
  "ecommexe-checkout-session"
);

let checkoutSession: {
  payload: string;
  key: string;
};

if (savedCheckout) {
  const parsed = JSON.parse(savedCheckout);

  checkoutSession =
    parsed.payload === checkoutPayload
      ? parsed
      : {
          payload: checkoutPayload,
          key: crypto.randomUUID(),
        };
} else {
  checkoutSession = {
    payload: checkoutPayload,
    key: crypto.randomUUID(),
  };
}

sessionStorage.setItem(
  "ecommexe-checkout-session",
  JSON.stringify(checkoutSession)
);
    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:5000";

      const response = await fetch(`${apiUrl}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": checkoutSession.key,
        },
        body: JSON.stringify(orderData),
      });

      const result = (await response.json()) as OrderResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to process your order."
        );
      }

      if (!result.payment?.authorizationUrl) {
        throw new Error(
          "Payment authorization URL was not returned."
        );
      }

      window.location.assign(result.payment.authorizationUrl);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

      setIsSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <main className={styles.page}>
        <section className={styles.emptyCart}>
          <ShoppingBag size={52} />
          <h1>Your cart is empty</h1>
          <p>Add some products before proceeding to checkout.</p>
          <Link href="/products" className={styles.primaryButton}>
            Browse Products
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/cart" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Cart
        </Link>

        <div className={styles.heading}>
          <h1>Checkout</h1>
          <p>Complete your details to continue to secure payment.</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.checkoutLayout}>
          <div className={styles.formSection}>
            <section className={styles.formCard}>
              <h2>Contact Information</h2>

              <div className={styles.formGrid}>
                <label>
                  Full Name
                  <input
                    type="text"
                    name="fullName"
                    placeholder="Enter your full name"
                    required
                    maxLength={150}
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    required
                    maxLength={255}
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter your phone number"
                    required
                    maxLength={30}
                  />
                </label>
              </div>
            </section>

            <section className={styles.formCard}>
              <h2>Delivery Address</h2>

              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Street Address
                  <input
                    type="text"
                    name="address"
                    placeholder="House number and street name"
                    required
                    maxLength={500}
                  />
                </label>

                <label>
                  City
                  <input
                    type="text"
                    name="city"
                    placeholder="Enter your city"
                    required
                    maxLength={100}
                  />
                </label>

                <label>
                  State
                  <input
                    type="text"
                    name="state"
                    placeholder="Enter your state"
                    required
                    maxLength={100}
                  />
                </label>

                <label className={styles.fullWidth}>
                  Additional Delivery Instructions (Optional)
                  <textarea
                    name="instructions"
                    placeholder="Any helpful directions for delivery?"
                    rows={3}
                    maxLength={1000}
                  />
                </label>
              </div>
            </section>

            <section className={styles.formCard}>
              <h2>Payment Method</h2>

              <div className={styles.paymentOption}>
                <CreditCard size={24} />

                <span>
                  <strong>Paystack Secure Payment</strong>
                  <small>
                    Pay securely using the payment options available
                    through Paystack.
                  </small>
                </span>
              </div>
            </section>

            {error && (
              <p role="alert" className={styles.demoNotice}>
                {error}
              </p>
            )}
          </div>

          <aside className={styles.summaryCard}>
            <h2>Order Summary</h2>

            <div className={styles.summaryItems}>
              {cart.map((item) => (
                <div
                  key={item.product.id}
                  className={styles.summaryItem}
                >
                  <div>
                    <strong>{item.product.name}</strong>
                    <span>Quantity: {item.quantity}</span>
                  </div>

                  <strong>
                    ₦{(
                      item.product.price * item.quantity
                    ).toLocaleString("en-NG")}
                  </strong>
                </div>
              ))}
            </div>

            <div className={styles.summaryLine}>
              <span>Items ({cartCount})</span>
              <strong>
                ₦{cartTotal.toLocaleString("en-NG")}
              </strong>
            </div>

            <div className={styles.summaryLine}>
              <span>Delivery</span>
              <strong>To be confirmed</strong>
            </div>

            <div className={styles.totalLine}>
              <span>Estimated Total</span>
              <strong>
                ₦{cartTotal.toLocaleString("en-NG")}
              </strong>
            </div>

            <p className={styles.demoNotice}>
              You will be redirected to Paystack to complete your
              payment. Your order will remain pending until payment
              is verified.
            </p>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Preparing Secure Payment..."
                : "Continue to Payment"}
            </button>
          </aside>
        </form>
      </div>
    </main>
  );
}
