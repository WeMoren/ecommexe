"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import styles from "./signin.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiResponse = {
  success: boolean;
  message?: string;
};

export default function SigninPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (new TextEncoder().encode(password).length > 72) {
      setError("Your password must not exceed 72 bytes.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to sign in.");
      }

      window.location.assign("/account");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleCredential(credential: string) {
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential }),
      });

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Google sign-in failed.");
      }

      window.location.assign("/account");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <header className={styles.heading}>
          <h1>Welcome back</h1>
          <p>Sign in to access your ECommExe account.</p>
        </header>

        {error && (
          <div className={styles.errorMessage} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSignin} className={styles.form}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />

          <label htmlFor="password">Password</label>
          <div className={styles.passwordField}>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />

            <button
              type="button"
              className={styles.passwordToggle}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle className={styles.spinner} size={18} />
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        <div className={styles.separator}>
          <span>OR</span>
        </div>

        <GoogleSignInButton
          onCredential={handleGoogleCredential}
          disabled={loading}
        />

        <p className={styles.footerText}>
          Don&apos;t have an account?{" "}
          <Link href="/account/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}