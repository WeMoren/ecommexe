
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, LoaderCircle } from "lucide-react";
import styles from "./verify-email.module.css";

type VerificationState = "loading" | "success" | "error";

type VerificationResponse = {
  success: boolean;
  message: string;
};

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<VerificationState>("loading");
  const [message, setMessage] = useState("Verifying your email address...");
  const submittedToken = useRef("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      setStatus("error");
      setMessage("This verification link is invalid or incomplete.");
      return;
    }

    if (submittedToken.current === token) return;
    submittedToken.current = token;

    async function verifyEmail() {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

        const response = await fetch(
          `${apiUrl}/api/customer/verify-email`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        const result =
          (await response.json()) as VerificationResponse;

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to verify your email address."
          );
        }

        setStatus("success");
        setMessage(result.message);
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again."
        );
      }
    }

    void verifyEmail();
  }, []);

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-live="polite">
        {status === "loading" && (
          <LoaderCircle
            className={styles.loadingIcon}
            size={52}
            aria-hidden="true"
          />
        )}

        {status === "success" && (
          <CheckCircle2
            className={styles.successIcon}
            size={52}
            aria-hidden="true"
          />
        )}

        {status === "error" && (
          <XCircle
            className={styles.errorIcon}
            size={52}
            aria-hidden="true"
          />
        )}

        <h1>
          {status === "loading"
            ? "Verifying your email"
            : status === "success"
              ? "Email verified"
              : "Verification unsuccessful"}
        </h1>

        <p>{message}</p>

        {status === "success" && (
          <Link href="/account/signin" className={styles.primaryButton}>
            Continue to sign in
          </Link>
        )}

        {status === "error" && (
          <Link href="/account/signup" className={styles.primaryButton}>
            Back to registration
          </Link>
        )}

        {status === "loading" && (
          <span className={styles.waitMessage}>
            This should only take a moment.
          </span>
        )}
      </section>
    </main>
  );
}
