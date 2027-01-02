
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, CheckCircle2 } from "lucide-react";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import styles from "./signup.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiResponse = {
  success: boolean;
  code?: string;
  message: string;
};

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);

  const [googleCredential, setGoogleCredential] = useState("");
  const [googlePhoneRequired, setGooglePhoneRequired] = useState(false);

  async function handleRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (new TextEncoder().encode(password).length > 72) {
      setError("Your password must not exceed 72 bytes.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
        }),
      });

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Registration failed.");
      }

      setRegistered(true);
      setMessage(result.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete registration."
      );
    } finally {
      setLoading(false);
    }
  }

  async function authenticateWithGoogle(
    credential: string,
    phoneNumber?: string
  ) {
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          credential,
          ...(phoneNumber ? { phone: phoneNumber } : {}),
        }),
      });

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success) {
        if (result.code === "PHONE_REQUIRED") {
          setGoogleCredential(credential);
          setGooglePhoneRequired(true);
          setError("");
          return;
        }

        throw new Error(result.message || "Google sign-up failed.");
      }

      window.location.assign("/account");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to authenticate with Google."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleCredential(credential: string) {
    setGoogleCredential(credential);
    setGooglePhoneRequired(false);
    void authenticateWithGoogle(credential);
  }

  async function handleGooglePhoneSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!googleCredential || !phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    await authenticateWithGoogle(googleCredential, phone.trim());
  }

  if (registered) {
    return (
      <main className={styles.page}>
        <section className={styles.card} aria-live="polite">
          <CheckCircle2 className={styles.successIcon} size={48} />
          <h1>Check your email</h1>
          <p>{message}</p>
          <p>
            Follow the verification link in your email to activate your
            account. The link expires after 24 hours.
          </p>
          <Link href="/account/signin" className={styles.primaryButton}>
            Continue to sign in
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <header className={styles.heading}>
          <h1>Create your account</h1>
          <p>Join EcommExe and enjoy a simpler shopping experience.</p>
        </header>

        {error && (
          <div className={styles.errorMessage} role="alert">
            {error}
          </div>
        )}

        {googlePhoneRequired ? (
          <form onSubmit={handleGooglePhoneSubmit} className={styles.form}>
            <p className={styles.notice}>
              One more step. Enter your phone number to finish creating
              your account.
            </p>

            <label htmlFor="google-phone">Phone number</label>
            <input
              id="google-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Enter your phone number"
              required
            />

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading}
            >
              {loading ? (
                <LoaderCircle className={styles.spinner} size={18} />
              ) : (
                "Complete sign-up"
              )}
            </button>

            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                setGooglePhoneRequired(false);
                setGoogleCredential("");
                setError("");
              }}
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleRegistration} className={styles.form}>
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                maxLength={150}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                required
              />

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

              <label htmlFor="phone">Phone number</label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Your phone number"
                required
              />

              <label htmlFor="password">Password</label>
              <div className={styles.passwordField}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 12 characters"
                  minLength={12}
                  maxLength={72}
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

              <p className={styles.helperText}>
                Use at least 12 characters. Passwords are case-sensitive.
              </p>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={loading}
              >
                {loading ? (
                  <LoaderCircle className={styles.spinner} size={18} />
                ) : (
                  "Create account"
                )}
              </button>
            </form>

            <div className={styles.separator}>
              <span>OR</span>
            </div>

            <GoogleSignInButton onCredential={handleGoogleCredential} />
          </>
        )}

        <p className={styles.footerText}>
          Already have an account?{" "}
          <Link href="/account/signin">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
