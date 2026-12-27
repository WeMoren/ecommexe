import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import OrdersManagement from "./OrdersManagement";
import styles from "./orders.module.css";

export default function AdminOrdersPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Order Management</h1>
          <p className={styles.pageDescription}>
            View customer orders, payment statuses and order details.
          </p>
        </div>
      </header>

      <OrdersManagement />
    </>
  );
}
