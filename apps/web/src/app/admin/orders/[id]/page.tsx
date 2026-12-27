import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import OrderDetails from "./OrderDetails";
import styles from "../orders.module.css";

type Props = {
  params: Promise<{ id: string }>;
};

async function OrderDetailsContent({ params }: Props) {
  const { id } = await params;

  return (
    <>
      <header className={styles.pageHeader}>
        <Link href="/admin/orders" className={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Orders
        </Link>

        <div>
          <h1 className={styles.pageTitle}>Order Details</h1>
          <p className={styles.pageDescription}>
            Review order information, customer details, payments and inventory.
          </p>
        </div>
      </header>

      <OrderDetails orderId={id} />
    </>
  );
}

export default function AdminOrderDetailsPage({ params }: Props) {
  return (
    <Suspense fallback={<div className={styles.stateMessage}>Loading order details...</div>}>
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}