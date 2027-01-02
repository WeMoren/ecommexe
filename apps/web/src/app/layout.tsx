import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteShell from "../components/SiteShell";
import Script from "next/script";
import { ThemeProvider } from "../components/ThemeProvider";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ecommexe.com"),
  title: {
    default: "EcommExe | Modern Shopping. Made Simple.",
    template: "%s | EcommExe",
  },
  description:
    "Discover a modern multi-category shopping experience with EcommExe. Explore products across different categories in one convenient place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
 return (
  <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
    <head>
      <Script
        id="ecommexe-theme-init"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            (function () {
              try {
                var isAdmin = window.location.pathname.startsWith("/admin");
                var key = isAdmin
                  ? "ecommexe-admin-theme"
                  : "ecommexe-storefront-theme";
                var saved = localStorage.getItem(key);
                var theme = saved === "light" || saved === "dark"
                  ? saved
                  : isAdmin ? "dark" : "light";

                document.documentElement.dataset.theme = theme;
              } catch {
                document.documentElement.dataset.theme =
                  window.location.pathname.startsWith("/admin")
                    ? "dark"
                    : "light";
              }
            })();
          `,
        }}
      />
    </head>
   <body>
      <Suspense fallback={null}>
        <ThemeProvider>
          <SiteShell>{children}</SiteShell>
        </ThemeProvider>
      </Suspense>
   </body>
  </html>
);
}
