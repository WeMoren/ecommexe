
"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Search,
  UserRound,
  Heart,
  ShoppingCart,
} from "lucide-react";

import { useCart } from "./CartProvider";
import styles from "../app/page.module.css";
import ThemeToggle from "./ThemeToggle";

const categories = [
  { name: "All Categories", slug: "" },
  { name: "Electronics", slug: "electronics" },
  { name: "Fashion", slug: "fashion" },
  { name: "Home & Living", slug: "home-living" },
  { name: "Phones & Tablets", slug: "phones-tablets" },
  { name: "Beauty", slug: "beauty" },
  { name: "Sports", slug: "sports" },
  { name: "Bags & Accessories", slug: "bags-accessories" },
  { name: "Groceries & Household", slug: "groceries-household" },
  { name: "Toys & Games", slug: "toys-games" },
];

export default function Header() {
  const { cartCount } = useCart();

  return (
    <header className={styles.header}>
      <div className={styles.headerMain}>
        <Link href="/" className={styles.brand} aria-label="EcommExe homepage">
          <Image
            src="/images/branding/ecommexe-logo-dark.png"
            alt="EcommExe"
            width={240}
            height={60}
          />
        </Link>

        <form className={styles.search} action="/products">
          <input
            type="search"
            name="search"
            placeholder="Search for products, brands and categories..."
            aria-label="Search products"
          />
          <button type="submit" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <div className={styles.headerActions}>
          <ThemeToggle />
          <Link href="/account" className={styles.headerAction}>
            <UserRound size={21} />
            <span>Account</span>
          </Link>

          <Link href="/wishlist" className={styles.headerAction}>
            <Heart size={21} />
            <span>Wishlist</span>
          </Link>

          <Link href="/cart" className={styles.headerAction}>
            <ShoppingCart size={21} />
            <span>Cart</span>
            <span className={styles.cartCount}>{cartCount}</span>
          </Link>
        </div>
      </div>

      <nav className={styles.categoryNav} aria-label="Product categories">
        {categories.map((category, index) => (
          <Link
            href={
              category.slug
                ? `/products?category=${category.slug}`
                : "/products"
            }
            key={category.slug || "all"}
            className={index === 0 ? styles.activeCategory : ""}
          >
            {category.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
