import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CategoriesManagement from "./CategoriesManagement";
import styles from "./categories.module.css";

export default function AdminCategoriesPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Category Management</h1>
          <p className={styles.pageDescription}>
            Organise your catalogue with product categories.
          </p>
        </div>
      </header>

      <CategoriesManagement />
    </>
  );
}
