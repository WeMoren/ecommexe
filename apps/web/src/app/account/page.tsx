"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut, Mail, Phone, UserRound } from "lucide-react";
import styles from "./account.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Customer = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl?: string | null;
};

type ProfileResponse = {
  success: boolean;
  customer?: Customer;
  message?: string;
};

export default function AccountPage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(`${API_URL}/api/customer/auth/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        const result = (await response.json()) as ProfileResponse;

        if (response.status === 401) {
          router.replace("/account/signin");
          return;
        }

        if (!response.ok || !result.success || !result.customer) {
          throw new Error(
            result.message || "Unable to retrieve your account."
          );
        }

        setCustomer(result.customer);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your account."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [router]);

  async function handleLogout() {
    setError("");
    setLoggingOut(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      const result = (await response.json()) as ProfileResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to sign out.");
      }

      router.replace("/account/signin");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign out."
      );
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className={styles.page} aria-live="polite">
        <LoaderCircle className={styles.spinner} size={28} />
        <p>Loading your account...</p>
      </main>
    );
  }

  if (!customer) {
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <h1>Account unavailable</h1>
          <p className={styles.errorMessage}>
            {error || "We couldn't load your account."}
          </p>
          <button
            className={styles.primaryButton}
            onClick={() => router.replace("/account/signin")}
          >
            Go to sign in
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <header className={styles.heading}>
          <div className={styles.avatar}>
            {customer.fullName.charAt(0).toUpperCase()}
          </div>

          <h1>My account</h1>
          <p>Welcome back, {customer.fullName}.</p>
        </header>

        {error && (
          <div className={styles.errorMessage} role="alert">
            {error}
          </div>
        )}

        <div className={styles.profile}>
          <div className={styles.profileItem}>
            <UserRound size={20} />
            <div>
              <span>Full name</span>
              <strong>{customer.fullName}</strong>
            </div>
          </div>

          <div className={styles.profileItem}>
            <Mail size={20} />
            <div>
              <span>Email address</span>
              <strong>{customer.email}</strong>
            </div>
          </div>

          <div className={styles.profileItem}>
            <Phone size={20} />
            <div>
              <span>Phone number</span>
              <strong>{customer.phone || "Not provided"}</strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={styles.logoutButton}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <LoaderCircle className={styles.spinner} size={18} />
          ) : (
            <LogOut size={18} />
          )}
          Sign out
        </button>
      </section>
    </main>
  );
}