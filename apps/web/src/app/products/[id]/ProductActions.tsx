
"use client";

import { useState } from "react";
import { ShoppingCart, Heart } from "lucide-react";

import { useCart } from "../../../components/CartProvider";
import type { Product } from "../../../data/products";
import styles from "./product-details.module.css";

export default function ProductActions({
  product,
}: {
  product: Product;
}) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    addToCart(product);
    setAdded(true);
  }

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.addToCart}
        onClick={handleAddToCart}
      >
        <ShoppingCart size={19} />
        {added ? "Added to Cart" : "Add to Cart"}
      </button>

      <button
        type="button"
        className={styles.wishlist}
        aria-label="Add to wishlist"
      >
        <Heart size={20} />
      </button>
    </div>
  );
}
