
import {
  Heart,
  ArrowRight,
  Monitor,
  Shirt,
  House,
  Smartphone,
  Sparkles,
  Dumbbell,
  Gamepad2,
  ShoppingBasket,
  Star,
  Tag,
  ShoppingBag,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import ProductImageCarousel from "../components/ProductImageCarousel";
import styles from "./page.module.css";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice: number | null;
  image: string;
  rating: number;
  reviews: number;
  discount: string | null;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const featuredCategories = [
  {
    name: "Electronics",
    description: "Gadgets, computers and accessories",
    icon: Monitor,
    href: "/products?category=electronics",
  },
  {
    name: "Fashion",
    description: "Clothing, shoes and accessories",
    icon: Shirt,
    href: "/products?category=fashion",
  },
  {
    name: "Home & Living",
    description: "Furniture, decor and home essentials",
    icon: House,
    href: "/products?category=home-living",
  },
  {
    name: "Phones & Tablets",
    description: "Smartphones, tablets and more",
    icon: Smartphone,
    href: "/products?category=phones-tablets",
  },
  {
    name: "Beauty",
    description: "Beauty, skincare and personal care",
    icon: Sparkles,
    href: "/products?category=beauty",
  },
  {
    name: "Sports",
    description: "Fitness, sports and outdoor gear",
    icon: Dumbbell,
    href: "/products?category=sports",
  },
  {
    name: "Bags & Accessories",
    description: "Bags and everyday accessories",
    icon: ShoppingBag,
    href: "/products?category=bags-accessories",
  },
  {
    name: "Groceries & Household",
    description: "Everyday essentials and groceries",
    icon: ShoppingBasket,
    href: "/products?category=groceries-household",
  },
  {
    name: "Toys & Games",
    description: "Toys, games and entertainment",
    icon: Gamepad2,
    href: "/products?category=toys-games",
  },
];

async function getFeaturedProducts(): Promise<Product[]> {
  const response = await fetch(`${API_URL}/api/products`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve featured products.");
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.products)) {
    throw new Error("Invalid products response.");
  }

  const products: Product[] = data.products.map(
    (product: Product) => ({
      ...product,
      id: Number(product.id),
      price: Number(product.price),
      oldPrice:
        product.oldPrice === null
          ? null
          : Number(product.oldPrice),
      rating: Number(product.rating),
      reviews: Number(product.reviews),
    })
  );

  return products.slice(0, 8);
}

async function HomeContent() {
  await connection();

  let featuredProducts: Product[] = [];
  let errorMessage = "";

  try {
    featuredProducts = await getFeaturedProducts();
  } catch (error) {
    console.error("Homepage products error:", error);
    errorMessage = "Featured products are temporarily unavailable.";
  }

  return (
    <main className={styles.page}>
      <section className={styles.welcome}>
        <div className={styles.welcomeContent}>
          <span className={styles.eyebrow}>WELCOME TO ECOMMEXE</span>

          <h1>
            Everything you need.
            <br />
            <span>All in one place.</span>
          </h1>

          <p>
            Discover great products across your favourite categories.
            Shopping made simple, convenient and enjoyable.
          </p>

          <Link href="/products" className={styles.shopButton}>
            Start shopping <ArrowRight size={18} />
          </Link>
        </div>

        <div className={styles.welcomeVisual}>
          <Image
              src="/images/hero-shopping.jpg"
              alt="A selection of lifestyle products available for shopping"
              width={700}
              height={500}
              priority
            />
        </div>
      </section>

      <ProductImageCarousel products={featuredProducts} />

      <section className={styles.shopCategories}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.sectionEyebrow}>EXPLORE OUR STORE</span>
            <h2>Shop by Category</h2>
            <p>Find what you need across our departments.</p>
          </div>

          <Link href="/products" className={styles.viewAll}>
            View all products <ArrowRight size={17} />
          </Link>
        </div>

        <div className={styles.categoryGrid}>
          {featuredCategories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                href={category.href}
                className={styles.categoryCard}
                key={category.name}
              >
                <span className={styles.categoryIcon}>
                  <Icon size={25} strokeWidth={1.8} />
                </span>

                <div className={styles.categoryInfo}>
                  <h3>{category.name}</h3>
                  <p>{category.description}</p>
                </div>

                <ArrowRight
                  size={18}
                  className={styles.categoryArrow}
                />
              </Link>
            );
          })}
        </div>
      </section>

      <section className={styles.featuredProducts}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.sectionEyebrow}>HANDPICKED FOR YOU</span>
            <h2>Featured Products</h2>
            <p>Discover some of our popular picks.</p>
          </div>

          <Link href="/products" className={styles.viewAll}>
            View all products <ArrowRight size={17} />
          </Link>
        </div>

        {errorMessage ? (
          <p role="alert">{errorMessage}</p>
        ) : featuredProducts.length === 0 ? (
          <p>No featured products are currently available.</p>
        ) : (
          <div className={styles.productGrid}>
            {featuredProducts.map((product) => (
              <article className={styles.productCard} key={product.id}>
                <Link
                  href={`/products/${product.id}`}
                  className={styles.productImage}
                >
                  <Image
                      src={product.image}
                      alt={product.name}
                      width={600}
                      height={600}
                    />

                  {product.discount && (
                    <span className={styles.discountBadge}>
                      {product.discount}
                    </span>
                  )}
                </Link>

                <div className={styles.productDetails}>
                  <span className={styles.productCategory}>
                    {product.category}
                  </span>

                  <h3>
                    <Link href={`/products/${product.id}`}>
                      {product.name}
                    </Link>
                  </h3>

                  <div className={styles.productRating}>
                    <Star size={14} fill="currentColor" />
                    <span>{product.rating}</span>
                    <span className={styles.reviewCount}>
                      ({product.reviews} reviews)
                    </span>
                  </div>

                  <div className={styles.productPricing}>
                    <strong>
                      ₦{product.price.toLocaleString("en-NG")}
                    </strong>

                    {product.oldPrice !== null && (
                      <del>
                        ₦{product.oldPrice.toLocaleString("en-NG")}
                      </del>
                    )}
                  </div>

                  <button
                    type="button"
                    className={styles.wishlistButton}
                    aria-label={`Add ${product.name} to wishlist`}
                  >
                    <Heart size={19} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.promoBanner}>
        <div className={styles.promoContent}>
          <span className={styles.promoEyebrow}>
            THE ECOMMEXE SHOPPING EXPERIENCE
          </span>

          <h2>
            Great finds.
            <br />
            Better shopping.
          </h2>

          <p>
            Explore a world of products across multiple categories.
            Find your next favourite item at EcommExe.
          </p>

          <Link href="/products" className={styles.promoButton}>
            Explore the store <ArrowRight size={18} />
          </Link>
        </div>

        <div className={styles.promoVisual}>
          <div className={styles.promoIcon}>
            <Tag size={54} strokeWidth={1.4} />
          </div>

          <span className={styles.promoVisualText}>
            MORE TO DISCOVER
          </span>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className={styles.page}>
          <p>Loading homepage...</p>
        </main>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
