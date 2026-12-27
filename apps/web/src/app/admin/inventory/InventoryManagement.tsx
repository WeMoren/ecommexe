"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Package,
  Boxes,
  AlertTriangle,
  TrendingUp,
  History,
  Plus,
  ArrowUpFromLine,
} from "lucide-react";
import styles from "./inventory.module.css";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Summary = {
  tracked_products: number;
  total_physical_stock: number;
  total_reserved_stock: number;
  total_available_stock: number;
  out_of_stock_products: number;
  low_stock_products: number;
  healthy_stock_products: number;
  untracked_products: number;
};

type InventoryProduct = {
  id: number;
  category_id: number;
  category_name: string;
  sku: string;
  name: string;
  image_url: string | null;
  price: string | number;
  is_active: boolean;
  track_inventory: boolean;
  physical_stock: number;
  low_stock_threshold: number;
  reserved_stock: number;
  available_stock: number | null;
  stock_status: "out" | "low" | "healthy" | "untracked";
};

type Movement = {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  movement_type: string;
  quantity_change: number;
  previous_stock: number;
  new_stock: number;
  reason: string;
  reference: string | null;
  created_at: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type AdjustmentForm = {
  movementType: string;
  quantityChange: string;
  reason: string;
  reference: string;
};

const emptyAdjustment: AdjustmentForm = {
  movementType: "restock",
  quantityChange: "",
  reason: "",
  reference: "",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusLabel(status: InventoryProduct["stock_status"]) {
  const labels = {
    out: "Out of stock",
    low: "Low stock",
    healthy: "Healthy",
    untracked: "Not tracked",
  };

  return labels[status];
}

export default function InventoryManagement() {
  const router = useRouter();

  const [summary, setSummary] = useState<Summary | null>(null);
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [stockStatus, setStockStatus] = useState("all");
  const [activeTab, setActiveTab] = useState<"products" | "history">(
    "products"
  );
  const [movementType, setMovementType] = useState("all");

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState("");

  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<InventoryProduct | null>(null);
  const [adjustment, setAdjustment] =
    useState<AdjustmentForm>(emptyAdjustment);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const handleUnauthorized = () => {
    router.replace("/admin/login");
  };

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/inventory/summary`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load inventory summary.");
      }

      setSummary(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load inventory summary."
      );
    } finally {
      setSummaryLoading(false);
    }
  }, [router]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        search,
        status: "active",
        stockStatus,
      });

      const response = await fetch(
        `${API_URL}/api/admin/inventory/?${params.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load inventory.");
      }

      setProducts(result.data || []);
      setPagination(
        result.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, stockStatus, router]);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (movementType !== "all") {
        params.set("type", movementType);
      }

      const response = await fetch(
        `${API_URL}/api/admin/inventory/movements?${params.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load movement history.");
      }

      setMovements(result.data || []);
      setPagination(
        result.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load movement history."
      );
    } finally {
      setLoading(false);
    }
  }, [page, movementType, router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadSummary();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadSummary]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (activeTab === "products") {
        void loadProducts();
      } else {
        void loadMovements();
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [activeTab, loadProducts, loadMovements]);

  useEffect(() => {
    setPage(1);
  }, [search, stockStatus, movementType, activeTab]);

  const refreshAll = () => {
    void loadSummary();

    if (activeTab === "products") {
      void loadProducts();
    } else {
      void loadMovements();
    }
  };

  const openAdjustment = (product: InventoryProduct) => {
    setSelectedProduct(product);
    setAdjustment(emptyAdjustment);
    setActionError("");
    setAdjustmentOpen(true);
  };

  const closeAdjustment = () => {
    if (saving) return;

    setAdjustmentOpen(false);
    setSelectedProduct(null);
    setAdjustment(emptyAdjustment);
    setActionError("");
  };

  const submitAdjustment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedProduct) return;

    const quantity = Number(adjustment.quantityChange);

    if (!Number.isSafeInteger(quantity) || quantity === 0) {
      setActionError("Enter a valid non-zero whole number.");
      return;
    }

    if (adjustment.movementType !== "correction" && quantity < 0) {
      setActionError("Enter a positive quantity for this adjustment type.");
      return;
    }

    let quantityChange = quantity;

    if (adjustment.movementType === "damage") {
      quantityChange = -quantity;
    } else if (adjustment.movementType === "correction") {
      const confirmed = window.confirm(
        "A negative quantity reduces stock; a positive quantity increases it. Continue?"
      );

      if (!confirmed) return;
    }

    setSaving(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/inventory/${selectedProduct.id}/adjustments`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            movementType: adjustment.movementType,
            quantityChange,
            reason: adjustment.reason.trim(),
            reference: adjustment.reference.trim() || null,
          }),
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to record inventory adjustment."
        );
      }

      setAdjustmentOpen(false);
      setSelectedProduct(null);
      setAdjustment(emptyAdjustment);

      await Promise.all([loadSummary(), loadProducts()]);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to record inventory adjustment."
      );
    } finally {
      setSaving(false);
    }
  };

  const currentPage = pagination.page || page;
  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className={styles.wrapper}>
      <section className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <div className={styles.summaryIcon}><Package size={20} /></div>
          <span>Tracked products</span>
          <strong>{summaryLoading ? "—" : summary?.tracked_products ?? 0}</strong>
          <small>Products with inventory tracking</small>
        </article>

        <article className={styles.summaryCard}>
          <div className={styles.summaryIcon}><Boxes size={20} /></div>
          <span>Physical stock</span>
          <strong>{summaryLoading ? "—" : summary?.total_physical_stock ?? 0}</strong>
          <small>Total units physically in stock</small>
        </article>

        <article className={styles.summaryCard}>
          <div className={styles.summaryIcon}><ArrowUpFromLine size={20} /></div>
          <span>Reserved units</span>
          <strong>{summaryLoading ? "—" : summary?.total_reserved_stock ?? 0}</strong>
          <small>Allocated to pending orders</small>
        </article>

        <article className={styles.summaryCard}>
          <div className={styles.summaryIcon}><TrendingUp size={20} /></div>
          <span>Available units</span>
          <strong>{summaryLoading ? "—" : summary?.total_available_stock ?? 0}</strong>
          <small>Available for new orders</small>
        </article>

        <article className={`${styles.summaryCard} ${styles.warningCard}`}>
          <div className={styles.summaryIcon}><AlertTriangle size={20} /></div>
          <span>Low stock</span>
          <strong>{summaryLoading ? "—" : summary?.low_stock_products ?? 0}</strong>
          <small>Products needing restock</small>
        </article>

        <article className={`${styles.summaryCard} ${styles.dangerCard}`}>
          <div className={styles.summaryIcon}><Package size={20} /></div>
          <span>Out of stock</span>
          <strong>{summaryLoading ? "—" : summary?.out_of_stock_products ?? 0}</strong>
          <small>Products with no available units</small>
        </article>
      </section>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.workspaceHeader}>
        <div>
          <h2>Stock management</h2>
          <p>Monitor product quantities and record inventory movements.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={refreshAll}
          disabled={loading || summaryLoading}
        >
          <RefreshCw size={16} className={loading ? styles.spinning : ""} />
          Refresh
        </button>
      </div>

      <div className={styles.tabs}>
        <button
          type="button"
          className={activeTab === "products" ? styles.activeTab : ""}
          onClick={() => setActiveTab("products")}
        >
          <Package size={17} />
          Inventory products
        </button>

        <button
          type="button"
          className={activeTab === "history" ? styles.activeTab : ""}
          onClick={() => setActiveTab("history")}
        >
          <History size={17} />
          Movement history
        </button>
      </div>

      {activeTab === "products" ? (
        <>
          <div className={styles.toolbar}>
            <label className={styles.searchBox}>
              <Search size={18} />
              <input
                type="search"
                placeholder="Search product name or SKU..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className={styles.filterSelect}
              value={stockStatus}
              onChange={(event) => setStockStatus(event.target.value)}
              aria-label="Filter by stock status"
            >
              <option value="all">All stock statuses</option>
              <option value="out">Out of stock</option>
              <option value="low">Low stock</option>
              <option value="healthy">Healthy stock</option>
              <option value="untracked">Not tracked</option>
            </select>
          </div>

          <div className={styles.resultsBar}>
            <span>
              Showing {products.length} of {pagination.total} products
            </span>
            <span>Page {currentPage} of {totalPages}</span>
          </div>

          <div className={styles.tableContainer}>
            {loading ? (
              <div className={styles.stateMessage}>Loading inventory...</div>
            ) : products.length === 0 ? (
              <div className={styles.stateMessage}>
                No products found for the selected filters.
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Physical</th>
                    <th>Reserved</th>
                    <th>Available</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className={styles.productCell}>
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt=""
                              className={styles.productImage}
                            />
                          ) : (
                            <div className={styles.productPlaceholder}>
                              <Package size={20} />
                            </div>
                          )}

                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.sku || "No SKU"}</span>
                          </div>
                        </div>
                      </td>

                      <td>{product.category_name}</td>
                      <td className={styles.stockNumber}>{product.physical_stock}</td>
                      <td>{product.reserved_stock}</td>
                      <td className={styles.stockNumber}>
                        {product.available_stock ?? "—"}
                      </td>
                      <td>
                        <span className={`${styles.status} ${styles[product.stock_status]}`}>
                          {statusLabel(product.stock_status)}
                        </span>
                      </td>
                      <td>
                        {product.track_inventory ? (
                          <button
                            type="button"
                            className={styles.adjustButton}
                            onClick={() => openAdjustment(product)}
                          >
                            <Plus size={15} />
                            Adjust
                          </button>
                        ) : (
                          <span className={styles.muted}>Not tracked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.historyHeading}>
              <h3>Inventory movement log</h3>
              <p>A record of stock increases, decreases and corrections.</p>
            </div>

            <select
              className={styles.filterSelect}
              value={movementType}
              onChange={(event) => setMovementType(event.target.value)}
              aria-label="Filter movement type"
            >
              <option value="all">All movements</option>
              <option value="restock">Restocks</option>
              <option value="sale">Sales</option>
              <option value="return">Returns</option>
              <option value="damage">Damaged goods</option>
              <option value="correction">Corrections</option>
            </select>
          </div>

          <div className={styles.resultsBar}>
            <span>{pagination.total} recorded movements</span>
            <span>Page {currentPage} of {totalPages}</span>
          </div>

          <div className={styles.tableContainer}>
            {loading ? (
              <div className={styles.stateMessage}>Loading movement history...</div>
            ) : movements.length === 0 ? (
              <div className={styles.stateMessage}>
                No inventory movements have been recorded yet.
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>Movement</th>
                    <th>Change</th>
                    <th>Previous</th>
                    <th>New stock</th>
                    <th>Reason</th>
                    <th>Reference</th>
                  </tr>
                </thead>

                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id}>
                      <td className={styles.dateCell}>{formatDate(movement.created_at)}</td>
                      <td>
                        <div className={styles.movementProduct}>
                          <strong>{movement.product_name}</strong>
                          <span>{movement.sku}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.movementType} ${styles[movement.movement_type] || ""}`}>
                          {movement.movement_type}
                        </span>
                      </td>
                      <td className={movement.quantity_change > 0 ? styles.positive : styles.negative}>
                        {movement.quantity_change > 0 ? "+" : ""}
                        {movement.quantity_change}
                      </td>
                      <td>{movement.previous_stock}</td>
                      <td>{movement.new_stock}</td>
                      <td className={styles.reasonCell}>{movement.reason}</td>
                      <td>{movement.reference || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <div className={styles.pagination}>
        <span>
          {pagination.total} {activeTab === "products" ? "products" : "movements"} total
        </span>

        <div>
          <button
            type="button"
            className={styles.pageButton}
            disabled={currentPage <= 1 || loading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            className={styles.pageButton}
            disabled={currentPage >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {adjustmentOpen && selectedProduct && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAdjustment();
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adjustment-title"
          >
            <header className={styles.modalHeader}>
              <div>
                <h2 id="adjustment-title">Adjust stock</h2>
                <p>{selectedProduct.name}</p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeAdjustment}
                disabled={saving}
                aria-label="Close adjustment form"
              >
                <X size={20} />
              </button>
            </header>

            <div className={styles.stockNotice}>
              <div>
                <span>Physical stock</span>
                <strong>{selectedProduct.physical_stock}</strong>
              </div>
              <div>
                <span>Reserved</span>
                <strong>{selectedProduct.reserved_stock}</strong>
              </div>
              <div>
                <span>Available</span>
                <strong>{selectedProduct.available_stock ?? "—"}</strong>
              </div>
            </div>

            <form className={styles.form} onSubmit={submitAdjustment}>
              <label>
                Adjustment type
                <select
                  value={adjustment.movementType}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      movementType: event.target.value,
                    }))
                  }
                >
                  <option value="restock">Restock — increase stock</option>
                  <option value="return">Customer return — increase stock</option>
                  <option value="damage">Damaged goods — decrease stock</option>
                  <option value="correction">Stock correction — either direction</option>
                </select>
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  step="1"
                  required
                  placeholder="e.g. 5 or -2"
                  value={adjustment.quantityChange}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      quantityChange: event.target.value,
                    }))
                  }
                />
                <small>
                  For corrections, use a positive number to increase stock or a negative number to decrease it.
                </small>
              </label>

              <label>
                Reason
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Explain why this stock adjustment is being made..."
                  value={adjustment.reason}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      reason: event.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Reference (optional)
                <input
                  type="text"
                  maxLength={100}
                  placeholder="Purchase order, return ID, etc."
                  value={adjustment.reference}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      reference: event.target.value,
                    }))
                  }
                />
              </label>

              {actionError && <div className={styles.error}>{actionError}</div>}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={closeAdjustment}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Record adjustment"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
