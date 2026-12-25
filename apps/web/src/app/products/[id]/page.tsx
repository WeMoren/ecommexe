
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Star, ArrowLeft } from "lucide-react";
import { connection } from "next/server";

import type { Product } from "../../../data/products";
import ProductActions from "./ProductActions";
import styles from "./product-details.module.css";


export const instant = false;

type ProductDetailsPageProps = {
  params: Promise<{ id: string }>;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getProduct(id: string): Promise<Product | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/products/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error("Failed to fetch product.");
    }

    const data = await response.json();

    if (!data.success || !data.product) {
      return null;
    }

    const item = data.product;

    return {
      id: Number(item.id),
      name: item.name,
      category: item.category,
      price: Number(item.price),
      oldPrice:
        item.oldPrice === null ? null : Number(item.oldPrice),
      image: item.image,
      rating: Number(item.rating),
      reviews: Number(item.reviews),
      discount: item.discount,
      description: item.description,
    };
  } catch (error) {
    console.error("Product fetch error:", error);
    throw error;
  }
}

export default async function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  await connection();

  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    notFound();
  }

  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <nav className={styles.breadcrumb}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">All Products</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        <Link href="/products" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to products
        </Link>

        <section className={styles.productLayout}>
          <div className={styles.imageSection}>
            {product.discount && (
              <span className={styles.discountBadge}>
                {product.discount}
              </span>
            )}

            <Image
              src={product.image}
              alt={product.name}
              width={700}
              height={700}
              priority
            />
          </div>

          <div className={styles.detailsSection}>
            <span className={styles.category}>{product.category}</span>

            <h1>{product.name}</h1>

            <div className={styles.rating}>
              <Star size={17} fill="currentColor" />
              <strong>{product.rating}</strong>
              <span>({product.reviews} reviews)</span>
            </div>

            <div className={styles.pricing}>
              <strong>
                ₦{product.price.toLocaleString("en-NG")}
              </strong>

              {product.oldPrice && (
                <del>
                  ₦{product.oldPrice.toLocaleString("en-NG")}
                </del>
              )}
            </div>

            <p className={styles.description}>
              {product.description}
            </p>

            <div className={styles.availability}>
              <span />
              Available for purchase
            </div>

            <ProductActions product={product} />

            <div className={styles.productInfo}>
              <p>Product ID: <strong>#{product.id}</strong></p>
              <p>Category: <strong>{product.category}</strong></p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
