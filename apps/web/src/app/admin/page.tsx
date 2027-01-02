"use client";

import {useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Package, Tags, Boxes, ShoppingCart,
  CreditCard, Users, LogOut, Menu, X, RefreshCw,
  TrendingUp, AlertTriangle, ArrowUpRight, ShieldCheck, UserRound,
} from "lucide-react";
import styles from "./admin.module.css";
import ThemeToggle from "../../components/ThemeToggle";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

type Admin = {
  id: string;
  fullName: string;
  email: string;
  role: string;
   avatarUrl?: string | null;
};

type Overview = {
  stats: {
    products: number;
    categories: number;
    customers: number;
    orders: number;
    revenue: number | string;
    lowStock: number;
  };
  recentOrders: {
    id: number;
    order_number: string;
    total_amount: number | string;
    currency: string;
    status: string;
    created_at: string;
    customer_name: string | null;
    customer_email: string | null;
    payment_status: string;
  }[];
  lowStockProducts: {
    id: number;
    name: string;
    sku: string;
    stock_quantity: number;
    low_stock_threshold: number;
  }[];
};

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Products", icon: Package },
  { label: "Categories", icon: Tags },
  { label: "Inventory", icon: Boxes },
  { label: "Orders", icon: ShoppingCart },
  { label: "Payments", icon: CreditCard },
  { label: "My Account", icon: UserRound },
];

function formatCurrency(amount: number | string, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [activeSection, setActiveSection] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const authResponse = await fetch(`${API_URL}/api/admin/auth/me`, {
        credentials: "include",
        cache: "no-store",
      });

      if (authResponse.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const authResult = await authResponse.json();

      if (!authResponse.ok || !authResult.success) {
        throw new Error(authResult.message || "Unable to verify admin session.");
      }

      setAdmin(authResult.admin);

      const overviewResponse = await fetch(`${API_URL}/api/admin/overview`, {
        credentials: "include",
        cache: "no-store",
      });

      if (overviewResponse.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const overviewResult = await overviewResponse.json();

      if (!overviewResponse.ok || !overviewResult.success) {
        throw new Error(overviewResult.message || "Unable to load dashboard data.");
      }

      setOverview(overviewResult.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the admin service."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
  const timeoutId = window.setTimeout(() => {
    void loadDashboard();
  }, 0);

  return () => window.clearTimeout(timeoutId);
}, [loadDashboard]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await fetch(`${API_URL}/api/admin/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      router.replace("/admin/login");
    }
  }

  const stats = overview?.stats;

  const statCards = [
    { label: "Active products", value: stats?.products ?? 0, icon: Package, detail: "Products in your catalogue" },
    { label: "Categories", value: stats?.categories ?? 0, icon: Tags, detail: "Store product categories" },
    { label: "Total customers", value: stats?.customers ?? 0, icon: Users, detail: "Registered customers" },
    { label: "Total orders", value: stats?.orders ?? 0, icon: ShoppingCart, detail: "Orders received" },
    { label: "Successful payments", value: formatCurrency(stats?.revenue ?? 0), icon: TrendingUp, detail: "Recorded successful payments" },
    { label: "Low-stock products", value: stats?.lowStock ?? 0, icon: AlertTriangle, detail: "Products needing attention", warning: true },
  ];

  return (
    <main className={styles.dashboard}>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>E</span>
          <span>Ecomm<span>Exe</span></span>
          <button className={styles.closeSidebar}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
              >
            <X size={20} />
          </button>
        </div>

        <div className={styles.sidebarLabel}>STORE MANAGEMENT</div>
        <nav className={styles.nav}>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={`${styles.navItem} ${activeSection === item.label ? styles.navActive : ""}`}
                onClick={() => {
                  setSidebarOpen(false);

                  if (item.label === "Products") {
                    router.push("/admin/products");
                    return;
                  }

                  if (item.label === "Categories") {
                    router.push("/admin/categories");
                    return;
                  }

                  if (item.label === "Inventory") {
                    router.push("/admin/inventory");
                    return;
                  }

                  if (item.label === "Orders") {
                    router.push("/admin/orders");
                    return;
                  }

                  if (item.label === "Payments") {
                      router.push("/admin/payments");
                      return;
                    }

                    if (item.label === "My Account") {
                      router.push("/admin/account");
                      return;
                    }

                  setActiveSection(item.label);
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {item.label === "Overview" && <span className={styles.activeDot} />}
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.adminIdentity}>
            <div className={styles.avatar}>
              {admin?.avatarUrl ? (
                <img src={admin.avatarUrl} alt="" />
              ) : (
                admin?.fullName?.charAt(0)?.toUpperCase() || "A"
              )}
            </div>
            <div className={styles.identityText}>
              <strong>{admin?.fullName || "Administrator"}</strong>
              <span>{admin?.role === "super_admin" ? "Super Admin" : "Admin"}</span>
            </div>
          </div>
          <button className={styles.logoutButton} onClick={handleLogout} disabled={loggingOut}>
            <LogOut size={18} />
            <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && <button className={styles.overlay} onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}

      <section className={styles.mainArea}>
        <header className={styles.topbar}>
          <button className={styles.menuButton} onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
            <Menu size={22} />
          </button>
          <div className={styles.breadcrumb}>
            <span>Admin</span>
            <span>/</span>
            <strong>{activeSection}</strong>
          </div>

          <div className={styles.topbarRight}>
            <ThemeToggle />
            <span className={styles.secureLabel}>
              <ShieldCheck size={16} /> Secure admin
            </span>
            <div className={styles.topAvatar}>
              {admin?.avatarUrl ? (
                <img src={admin.avatarUrl} alt="" />
              ) : (
                admin?.fullName?.charAt(0)?.toUpperCase() || "A"
              )}
            </div>
          </div>

        </header>

        <div className={styles.content}>
          <div className={styles.pageHeading}>
            <div>
              <p className={styles.eyebrow}>YOUR STORE AT A GLANCE</p>
              <h1>{activeSection === "Overview" ? "Dashboard overview" : activeSection}</h1>
              <p className={styles.pageSubtitle}>
                {activeSection === "Overview"
                  ? "Monitor your store performance and keep operations moving."
                  : `The ${activeSection.toLowerCase()} management workspace is coming next.`}
              </p>
            </div>
            {activeSection === "Overview" && (
              <button className={styles.refreshButton} onClick={loadDashboard} disabled={loading}>
                <RefreshCw size={16} className={loading ? styles.spinning : ""} />
                Refresh
              </button>
            )}
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <span className={styles.spinner} />
              <p>Loading your store dashboard...</p>
            </div>
          ) : error ? (
            <div className={styles.errorState}>
              <AlertTriangle size={25} />
              <h2>Dashboard unavailable</h2>
              <p>{error}</p>
              <button onClick={loadDashboard}>Try again</button>
            </div>
          ) : activeSection !== "Overview" ? (
            <div className={styles.comingSoon}>
              <div className={styles.comingSoonIcon}><Package size={27} /></div>
              <h2>{activeSection} management</h2>
              <p>This section will be connected to your store data and management actions in the next development steps.</p>
              <button onClick={() => setActiveSection("Overview")}>Back to overview</button>
            </div>
          ) : overview && (
            <>
              <div className={styles.statsGrid}>
                {statCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <article className={styles.statCard} key={card.label}>
                      <div className={`${styles.statIcon} ${card.warning ? styles.warningIcon : ""}`}>
                        <Icon size={20} />
                      </div>
                      <p>{card.label}</p>
                      <strong className={styles.statValue}>{card.value}</strong>
                      <span>{card.detail}</span>
                    </article>
                  );
                })}
              </div>

              <div className={styles.dataGrid}>
                <section className={styles.dataCard}>
                  <div className={styles.cardHeading}>
                    <div>
                      <h2>Recent orders</h2>
                      <p>Your latest customer orders</p>
                    </div>
                    <button onClick={() => setActiveSection("Orders")}>
                      View orders <ArrowUpRight size={15} />
                    </button>
                  </div>

                  {overview.recentOrders.length === 0 ? (
                    <div className={styles.emptyState}>No orders have been received yet.</div>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table>
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.recentOrders.map((order) => (
                            <tr key={order.id}>
                              <td className={styles.orderNumber}>{order.order_number}</td>
                              <td>
                                <strong className={styles.customerName}>{order.customer_name || "Guest"}</strong>
                                <span className={styles.customerEmail}>{order.customer_email || "—"}</span>
                              </td>
                              <td className={styles.amount}>{formatCurrency(order.total_amount, order.currency || "NGN")}</td>
                              <td>
                                <span className={`${styles.status} ${styles[order.status?.toLowerCase()] || ""}`}>
                                  {order.status}
                                </span>
                              </td>
                              <td className={styles.date}>{formatDate(order.created_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className={styles.dataCard}>
                  <div className={styles.cardHeading}>
                    <div>
                      <h2>Stock alerts</h2>
                      <p>Products that need restocking</p>
                    </div>
                    <button onClick={() => router.push("/admin/inventory")}>
                      Inventory <ArrowUpRight size={15} />
                    </button>
                  </div>

                  {overview.lowStockProducts.length === 0 ? (
                    <div className={styles.emptyState}>
                      <ShieldCheck size={22} />
                      <span>No low-stock products. Inventory looks good.</span>
                    </div>
                  ) : (
                    <div className={styles.stockList}>
                      {overview.lowStockProducts.map((product) => (
                        <div className={styles.stockItem} key={product.id}>
                          <div className={styles.productIcon}><Package size={18} /></div>
                          <div className={styles.stockInfo}>
                            <strong>{product.name}</strong>
                            <span>SKU: {product.sku || "Not assigned"}</span>
                          </div>
                          <div className={styles.stockCount}>
                            <strong>{product.stock_quantity}</strong>
                            <span>Threshold: {product.low_stock_threshold}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          <footer className={styles.pageFooter}>EcommExe Admin · Store management</footer>
        </div>
      </section>
    </main>
  );
}
