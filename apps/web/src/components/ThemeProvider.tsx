
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";

export type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEYS = {
  storefront: "ecommexe-storefront-theme",
  admin: "ecommexe-admin-theme",
} as const;

function getThemeKey(pathname: string) {
  return pathname.startsWith("/admin")
    ? STORAGE_KEYS.admin
    : STORAGE_KEYS.storefront;
}

function getDefaultTheme(pathname: string): Theme {
  return pathname.startsWith("/admin") ? "dark" : "light";
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const key = getThemeKey(pathname);
    const savedTheme = localStorage.getItem(key);
    const nextTheme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : getDefaultTheme(pathname);

    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, [pathname]);

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";

    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem(getThemeKey(pathname), nextTheme);
  }, [pathname, theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }

  return context;
}
