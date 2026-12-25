
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import styles from "./ProductImageCarousel.module.css";

type CarouselProduct = {
  id: number;
  name: string;
  image: string;
  price: number;
  category: string;
};

export default function ProductImageCarousel({
  products,
}: {
  products: CarouselProduct[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (products.length < 2) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % products.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [products.length]);

  if (products.length === 0) return null;

  const product = products[activeIndex];

  function showPrevious() {
    setActiveIndex((current) =>
      (current - 1 + products.length) % products.length
    );
  }

  function showNext() {
    setActiveIndex((current) => (current + 1) % products.length);
  }

  return (
    <section
      className={styles.carouselSection}
      aria-label="Featured product image carousel"
    >
      <div className={styles.carousel}>
        <div className={styles.productImage}>
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 600px) 40vw, 180px"
          />
        </div>

        <div className={styles.productInfo}>
          <span className={styles.eyebrow}>
            DISCOVER SOMETHING NEW
          </span>

          <span className={styles.category}>
            {product.category}
          </span>

          <h2>{product.name}</h2>

          <strong>
            ₦{product.price.toLocaleString("en-NG")}
          </strong>

          <Link href={`/products/${product.id}`}>
            View product <ArrowRight size={15} />
          </Link>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous product"
          >
            <ArrowLeft size={17} />
          </button>

          <span>
            {activeIndex + 1} / {products.length}
          </span>

          <button
            type="button"
            onClick={showNext}
            aria-label="Next product"
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
