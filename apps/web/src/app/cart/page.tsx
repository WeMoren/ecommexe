"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Minus, Plus, Trash2, ArrowRight } from "lucide-react";

import { useCart } from "../../components/CartProvider";
import styles from "./cart.module.css";

export default function CartPage() {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    cartTotal,
  } = useCart();

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.heading}>
          <span>YOUR SHOPPING BAG</span>
          <h1>Shopping Cart</h1>
          <p>Review your items before proceeding to checkout.</p>
        </div>

        {cart.length === 0 ? (
          <div className={styles.emptyCart}>
            <ShoppingBag size={55} strokeWidth={1.4} />
            <h2>Your cart is empty</h2>
            <p>You haven&apos;t added any products to your cart yet.</p>
            <Link href="/products" className={styles.shopButton}>
              Start shopping <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className={styles.cartLayout}>
            <section className={styles.cartItems}>
              <div className={styles.itemsHeading}>
                <h2>Your Items</h2>
                <span>{cart.length} products</span>
              </div>

              {cart.map((item) => (
                <article
                  className={styles.cartItem}
                  key={item.product.id}
                >
                  <Link
                    href={`/products/${item.product.id}`}
                    style={{
                      position: "relative",
                      display: "block",
                      width: "100%",
                      height: "100%",
                    }}
                  >
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      className={styles.productImage}
                      fill
                      sizes="(max-width: 750px) 75px, (max-width: 1000px) 90px, 115px"
                    />
                  </Link>

                  <div className={styles.itemDetails}>
                    <span>{item.product.category}</span>
                    <Link href={`/products/${item.product.id}`}>
                      <h3>{item.product.name}</h3>
                    </Link>

                    <strong>
                      ₦{item.product.price.toLocaleString("en-NG")}
                    </strong>

                    <div className={styles.quantityControl}>
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateQuantity(
                            item.product.id,
                            item.quantity - 1
                          )
                        }
                      >
                        <Minus size={15} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          updateQuantity(
                            item.product.id,
                            item.quantity + 1
                          )
                        }
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <div className={styles.itemRight}>
                    <strong>
                      ₦{(item.product.price * item.quantity).toLocaleString("en-NG")}
                    </strong>

                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => removeFromCart(item.product.id)}
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>
                </article>
              ))}

              <Link href="/products" className={styles.continueShopping}>
                Continue shopping
              </Link>
            </section>

            <aside className={styles.summary}>
              <h2>Order Summary</h2>

              <div className={styles.summaryRow}>
                <span>Subtotal</span>
                <strong>₦{cartTotal.toLocaleString("en-NG")}</strong>
              </div>

              <div className={styles.summaryRow}>
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className={styles.totalRow}>
                <span>Estimated Total</span>
                <strong>₦{cartTotal.toLocaleString("en-NG")}</strong>
              </div>

              <Link href="/checkout" className={styles.checkoutButton}>
                Proceed to Checkout <ArrowRight size={17} />
              </Link>

              <p className={styles.summaryNote}>
                Shipping charges will be confirmed during checkout.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
