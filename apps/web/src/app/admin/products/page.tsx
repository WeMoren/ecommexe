import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ProductsManagement from "./ProductsManagement";
import styles from "./products.module.css";

export default function AdminProductsPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Product Management</h1>
          <p className={styles.pageDescription}>
            Manage your products, pricing, images and availability.
          </p>
        </div>
      </header>

      <ProductsManagement />
    </>
  );
}