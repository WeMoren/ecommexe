
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PaymentsManagement from "./PaymentsManagement";
import styles from "../orders/orders.module.css";

export default function AdminPaymentsPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Payment Management</h1>
          <p className={styles.pageDescription}>
            Review payment transactions, statuses and refund activity.
          </p>
        </div>
      </header>

      <PaymentsManagement />
    </>
  );
}
