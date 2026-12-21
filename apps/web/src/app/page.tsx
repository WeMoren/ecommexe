"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

type ApiResponse = {
  success: boolean;
  message: string;
  timestamp: string;
};

type ConnectionStatus = "connecting" | "connected" | "disconnected";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [apiData, setApiData] = useState<ApiResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function checkApi() {
      try {
        const response = await fetch(`${API_URL}/api/health`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("API request failed");
        }

        const data: ApiResponse = await response.json();

        setApiData(data);
        setStatus("connected");
      } catch {
        if (!controller.signal.aborted) {
          setStatus("disconnected");
          setApiData(null);
        }
      }
    }

    checkApi();

    return () => controller.abort();
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}>
          <span className={styles.brandIcon}>c</span>
          <span>commerce<span className={styles.brandAccent}>Exe</span></span>
        </a>

        <span className={styles.environment}>
          <span className={styles.environmentDot} />
          DEVELOPMENT ENVIRONMENT
        </span>
      </header>

      <section className={styles.hero}>
        <span className={styles.eyebrow}>PROJECT INITIALIZATION</span>

        <h1>
          Modern shopping.
          <br />
          <span>Made simple.</span>
        </h1>

        <p>
          We're building a modern, multi-category shopping experience
          designed around simplicity, convenience and trust.
        </p>

        <div className={styles.statusCard}>
          <div className={styles.statusHeading}>
            <div>
              <span className={styles.cardLabel}>BACKEND CONNECTIVITY</span>
              <h2>API Connection</h2>
            </div>

            <span className={`${styles.statusBadge} ${styles[status]}`}>
              <span className={styles.statusDot} />
              {status === "connecting"
                ? "Connecting"
                : status === "connected"
                  ? "Connected"
                  : "Disconnected"}
            </span>
          </div>

          <div className={styles.statusBody}>
            <div className={styles.statusIcon}>
              {status === "connected" ? "✓" : status === "connecting" ? "…" : "!"}
            </div>

            <div>
              <strong>
                {status === "connected"
                  ? "Backend is responding"
                  : status === "connecting"
                    ? "Establishing connection"
                    : "Unable to reach backend"}
              </strong>

              <p>
                {apiData?.message ??
                  (status === "connecting"
                    ? "Contacting the commerceExe API..."
                    : "Check that the Express server is running on port 5000.")}
              </p>
            </div>
          </div>

          <div className={styles.statusFooter}>
            <span>API ENDPOINT</span>
            <code>{API_URL || "Not configured"}/api/health</code>
          </div>
        </div>
      </section>

      <section className={styles.foundation}>
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>OUR FOUNDATION</span>
          <h2>Built with purpose.</h2>
          <p>The technologies powering commerceExe.</p>
        </div>

        <div className={styles.techGrid}>
          <article className={styles.techCard}>
            <span className={styles.techNumber}>01</span>
            <h3>Next.js</h3>
            <p>Modern frontend and SEO-friendly rendering.</p>
            <span className={styles.techTag}>FRONTEND</span>
          </article>

          <article className={styles.techCard}>
            <span className={styles.techNumber}>02</span>
            <h3>Express.js</h3>
            <p>Backend API and application business logic.</p>
            <span className={styles.techTag}>BACKEND</span>
          </article>

          <article className={styles.techCard}>
            <span className={styles.techNumber}>03</span>
            <h3>TypeScript</h3>
            <p>Type safety and maintainable application code.</p>
            <span className={styles.techTag}>LANGUAGE</span>
          </article>

          <article className={styles.techCard}>
            <span className={styles.techNumber}>04</span>
            <h3>PostgreSQL</h3>
            <p>Our planned relational database foundation.</p>
            <span className={styles.techTag}>DATABASE · PLANNED</span>
          </article>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>commerceExe</span>
        <span>Modern shopping. Made simple.</span>
        <span>Development build · 2026</span>
      </footer>
    </main>
  );
}
