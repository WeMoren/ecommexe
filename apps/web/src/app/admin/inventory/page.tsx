import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import InventoryManagement from "./InventoryManagement";
import styles from "./inventory.module.css";

export default function AdminInventoryPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Inventory Management</h1>
          <p className={styles.pageDescription}>
            Monitor stock levels, manage adjustments and track inventory movements.
          </p>
        </div>
      </header>

      <InventoryManagement />
    </>
  );
}
