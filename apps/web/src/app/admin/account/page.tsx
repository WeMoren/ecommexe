import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AccountManagement from "./AccountManagement";
import styles from "../orders/orders.module.css";

export default function AdminAccountPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Overview
        </Link>

        <div>
          <h1 className={styles.pageTitle}>My Account</h1>
          <p className={styles.pageDescription}>
            Manage your administrator profile and account security.
          </p>
        </div>
      </header>

      <AccountManagement />
    </>
  );
}