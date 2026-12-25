
import {
  Heart,
  ArrowRight,
  Star,
  SlidersHorizontal,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import styles from "./products.module.css";

type Product = {
  id: number;
  name: string;
  slug: string;
  category: string;
  price: number;
  oldPrice: number | null;
  image: string;
  rating: number;
  reviews: number;
  discount: string | null;
  description: string;
};

type SearchParams = {
  page?: string | string[];
  category?: string | string[];
  search?: string | string[];
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const categories = [
  { name: "All Categories", slug: "" },
  { name: "Electronics", slug: "electronics" },
  { name: "Fashion", slug: "fashion" },
  { name: "Home & Living", slug: "home-living" },
  { name: "Phones & Tablets", slug: "phones-tablets" },
  { name: "Beauty", slug: "beauty" },
  { name: "Sports", slug: "sports" },
  { name: "Toys & Games", slug: "toys-games" },
  { name: "Groceries & Household", slug: "groceries-household" },
  { name: "Bags & Accessories", slug: "bags-accessories" },
];

function getParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function buildProductsUrl(params: {
  page?: number;
  category?: string;
  search?: string;
}) {
  const query = new URLSearchParams();

  if (params.page && params.page > 1) {
    query.set("page", String(params.page));
  }

  if (params.category) {
    query.set("category", params.category);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  const queryString = query.toString();

  return queryString ? `/products?${queryString}` : "/products";
}

async function getProducts(params: {
  page: number;
  category: string;
  search: string;
}) {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: "20",
  });

  if (params.category) {
    query.set("category", params.category);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  const response = await fetch(
    `${API_URL}/api/products?${query.toString()}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve products.");
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.products)) {
    throw new Error("Invalid products response.");
  }

  return {
    products: data.products.map((product: Product) => ({
      ...product,
      id: Number(product.id),
      price: Number(product.price),
      oldPrice:
        product.oldPrice === null ? null : Number(product.oldPrice),
      rating: Number(product.rating),
      reviews: Number(product.reviews),
    })),
    total: Number(data.total),
    totalPages: Number(data.totalPages),
  };
}

async function ProductsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const params = await searchParams;

  const pageValue = Number(getParam(params.page) || "1");
  const page =
    Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  const category = getParam(params.category) || "";
  const search = getParam(params.search)?.trim() || "";

  const validCategory = categories.some(
    (item) => item.slug === category
  );

  const selectedCategory = validCategory ? category : "";

  let products: Product[] = [];
  let total = 0;
  let totalPages = 0;
  let errorMessage = "";

  try {
    const result = await getProducts({
      page,
      category: selectedCategory,
      search,
    });

    products = result.products;
    total = result.total;
    totalPages = result.totalPages;
  } catch (error) {
    console.error("Products page error:", error);
    errorMessage =
      "We couldn't load products right now. Please try again later.";
  }

  const firstProduct = total === 0 ? 0 : (page - 1) * 20 + 1;
  const lastProduct = Math.min(page * 20, total);

  return (
    <main className={styles.page}>
      <section className={styles.productsSection}>
        <div className={styles.breadcrumb}>
          <Link href="/">Home</Link>
          <span>/</span>
          <span>All Products</span>
        </div>

        <div className={styles.pageHeading}>
          <div>
            <span className={styles.eyebrow}>EXPLORE OUR STORE</span>
            <h1>All Products</h1>
            <p>
              Discover products across all your favourite categories.
            </p>
          </div>

          <span className={styles.productCount}>
            {total.toLocaleString("en-NG")} products
          </span>
        </div>

        <div className={styles.catalogLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.filterHeading}>
              <SlidersHorizontal size={18} />
              <h2>Filters</h2>
            </div>

            <div className={styles.filterGroup}>
              <h3>Categories</h3>

              {categories.map((item) => {
                const isSelected = selectedCategory === item.slug;

                return (
                  <Link
                    href={buildProductsUrl({
                      category: item.slug,
                      search,
                    })}
                    key={item.slug || "all"}
                    className={
                      isSelected ? styles.selectedFilter : ""
                    }
                    aria-current={isSelected ? "page" : undefined}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </aside>

          <div className={styles.catalog}>
            <form
              action="/products"
              method="GET"
              className={styles.catalogSearch}
            >
              <Search size={18} />

              <input
                type="search"
                name="search"
                placeholder="Search products by name..."
                defaultValue={search}
                aria-label="Search products"
              />

              {selectedCategory && (
                <input
                  type="hidden"
                  name="category"
                  value={selectedCategory}
                />
              )}

              <button type="submit">Search</button>
            </form>

            <div className={styles.catalogToolbar}>
              <p>
                Showing <strong>{firstProduct}–{lastProduct}</strong>
                {" "}of <strong>{total}</strong> products
              </p>
            </div>

            {errorMessage ? (
              <p role="alert">{errorMessage}</p>
            ) : products.length === 0 ? (
              <div className={styles.emptyState}>
                <h2>No products found</h2>
                <p>
                  Try another search term or explore a different category.
                </p>
                <Link href="/products">View all products</Link>
              </div>
            ) : (
              <div className={styles.productGrid}>
                {products.map((product) => (
                  <Link
                    href={`/products/${product.id}`}
                    className={styles.productCard}
                    key={product.id}
                  >
                    <div className={styles.productImage}>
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

                      <button
                        type="button"
                        className={styles.wishlistButton}
                        aria-label={`Add ${product.name} to wishlist`}
                      >
                        <Heart size={19} />
                      </button>
                    </div>

                    <div className={styles.productDetails}>
                      <span className={styles.productCategory}>
                        {product.category}
                      </span>

                      <h3>{product.name}</h3>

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
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {!errorMessage && totalPages > 1 && (
              <nav
                className={styles.pagination}
                aria-label="Product pages"
              >
                <Link
                  href={buildProductsUrl({
                    page: page - 1,
                    category: selectedCategory,
                    search,
                  })}
                  aria-disabled={page <= 1}
                  className={
                    page <= 1 ? styles.disabledPage : ""
                  }
                  tabIndex={page <= 1 ? -1 : undefined}
                >
                  <ChevronLeft size={17} />
                  Previous
                </Link>

                <span>
                  Page <strong>{page}</strong> of{" "}
                  <strong>{totalPages}</strong>
                </span>

                <Link
                  href={buildProductsUrl({
                    page: page + 1,
                    category: selectedCategory,
                    search,
                  })}
                  aria-disabled={page >= totalPages}
                  className={
                    page >= totalPages ? styles.disabledPage : ""
                  }
                  tabIndex={page >= totalPages ? -1 : undefined}
                >
                  Next
                  <ChevronRight size={17} />
                </Link>
              </nav>
            )}
          </div>
        </div>

        <Link href="/" className={styles.backHome}>
          <ArrowRight size={16} />
          Back to homepage
        </Link>
      </section>
    </main>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className={styles.page}>
          <section className={styles.productsSection}>
            <p>Loading products...</p>
          </section>
        </main>
      }
    >
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
