
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Ban,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  ImagePlus,
  Upload,
} from "lucide-react";
import styles from "./products.module.css";
import Image from "next/image";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Category = {
  id: number;
  name: string;
};

type Product = {
  id: number;
  category_id: number;
  category_name: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  old_price: string | number | null;
  image_url: string;
  is_active: boolean;
  stock_quantity: number;
  low_stock_threshold: number;
  track_inventory: boolean;
};

type ProductForm = {
  category_id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  old_price: string;
  image_url: string;
  stock_quantity: string;
  low_stock_threshold: string;
  track_inventory: boolean;
};

const emptyForm: ProductForm = {
  category_id: "",
  sku: "",
  name: "",
  slug: "",
  description: "",
  price: "",
  old_price: "",
  image_url: "",
  stock_quantity: "0",
  low_stock_threshold: "5",
  track_inventory: true,
};

export default function ProductsManagement() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState("");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  // Release temporary browser image previews when they change or unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearSelectedImage = () => {
    setSelectedImage(null);
    setPreviewUrl("");
    setUploadStatus("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/categories`, {
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (response.ok && result.success) {
        setCategories(result.categories || []);
      }
    } catch {
      setError("Unable to load product categories.");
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
        status,
      });

      if (categoryId) {
        params.set("categoryId", categoryId);
      }

      const response = await fetch(
        `${API_URL}/api/admin/products?${params.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load products.");
      }

      setProducts(result.data || []);
      setTotal(result.pagination?.total || 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, categoryId, router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadCategories]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadProducts();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadProducts]);

  const openCreateForm = () => {
    clearSelectedImage();
    setEditingProduct(null);
    setForm(emptyForm);
    setActionError("");
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    clearSelectedImage();
    setEditingProduct(product);

    setForm({
      category_id: String(product.category_id),
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      price: String(product.price),
      old_price: product.old_price == null ? "" : String(product.old_price),
      image_url: product.image_url,
      stock_quantity: String(product.stock_quantity),
      low_stock_threshold: String(product.low_stock_threshold),
      track_inventory: product.track_inventory,
    });

    setActionError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;

    clearSelectedImage();
    setFormOpen(false);
  };

  const updateForm = (
    field: keyof ProductForm,
    value: string | boolean
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleImageSelection = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setActionError("");
    setUploadStatus("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setActionError("Only JPEG, PNG, and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setActionError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    setUploading(true);
    setUploadStatus("Uploading image to Cloudinary...");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `${API_URL}/api/admin/uploads/product-image`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        throw new Error("Your session has expired. Please log in again.");
      }

      const result = await response.json();

      if (!response.ok || !result.success || !result.data?.imageUrl) {
        throw new Error(result.message || "Unable to upload product image.");
      }

      setUploadStatus("Image uploaded successfully.");
      return result.data.imageUrl;
    } catch (err) {
      setUploadStatus("");

      throw new Error(
        err instanceof Error ? err.message : "Unable to upload product image."
      );
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedImage && !form.image_url.trim()) {
      setActionError("Please select a product image.");
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      let imageUrl = form.image_url.trim();

      // Upload the selected image before saving the product.
      if (selectedImage) {
        imageUrl = await uploadProductImage(selectedImage);
      }

      const payload: Record<string, unknown> = {
        category_id: Number(form.category_id),
        sku: form.sku.trim(),
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        old_price:
          form.old_price.trim() === "" ? null : Number(form.old_price),
        image_url: imageUrl,
        low_stock_threshold: Number(form.low_stock_threshold),
        track_inventory: form.track_inventory,
      };

      if (!editingProduct) {
        payload.stock_quantity = form.track_inventory
          ? Number(form.stock_quantity)
          : 0;
      }

      const response = await fetch(
        editingProduct
          ? `${API_URL}/api/admin/products/${editingProduct.id}`
          : `${API_URL}/api/admin/products`,
        {
          method: editingProduct ? "PUT" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save product.");
      }

      clearSelectedImage();
      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const deactivateProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Deactivate "${product.name}"? It will no longer appear in the active catalogue.`
    );

    if (!confirmed) return;

    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/products/${product.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to deactivate product.");
      }

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to deactivate product."
      );
    }
  };

  return (
    <section className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <label className={styles.searchBox}>
            <Search size={17} />
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <button className={styles.primaryButton} onClick={openCreateForm}>
          <Plus size={17} />
          Add product
        </button>
      </div>

      <div className={styles.resultsBar}>
        <span>{total} products</span>

        <button
          className={styles.refreshButton}
          onClick={loadProducts}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.stateMessage}>Loading products...</div>
        ) : products.length === 0 ? (
          <div className={styles.stateMessage}>
            No products found. Try changing your filters or add a product.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className={styles.productCell}>
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        width={64}
                        height={64}
                        className={styles.productImage}
                      />
                      <span>{product.name}</span>
                    </div>
                  </td>

                  <td>{product.sku}</td>
                  <td>{product.category_name || "—"}</td>

                  <td>
                    ₦
                    {Number(product.price).toLocaleString("en-NG", {
                      minimumFractionDigits: 2,
                    })}
                  </td>

                  <td>
                    {product.track_inventory
                      ? product.stock_quantity
                      : "Not tracked"}
                  </td>

                  <td>
                    <span
                      className={
                        product.is_active
                          ? styles.activeStatus
                          : styles.inactiveStatus
                      }
                    >
                      {product.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <div className={styles.actions}>
                      <button
                        className={styles.iconButton}
                        onClick={() => openEditForm(product)}
                        title="Edit product"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil size={16} />
                      </button>

                      {product.is_active && (
                        <button
                          className={`${styles.iconButton} ${styles.dangerButton}`}
                          onClick={() => deactivateProduct(product)}
                          title="Deactivate product"
                          aria-label={`Deactivate ${product.name}`}
                        >
                          <Ban size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className={styles.pagination}>
        <span>
          Page {page} of {totalPages}
        </span>

        <div>
          <button
            className={styles.pageButton}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            className={styles.pageButton}
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page >= totalPages || loading}
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {formOpen && (
        <div className={styles.modalBackdrop}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="product-form-title">
                  {editingProduct ? "Edit product" : "Add product"}
                </h2>

                <p>
                  {editingProduct
                    ? "Update product information."
                    : "Add a new item to your catalogue."}
                </p>
              </div>

              <button
                className={styles.iconButton}
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveProduct} className={styles.form}>
              <label>
                Product name
                <input
                  required
                  maxLength={200}
                  value={form.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                />
              </label>

              <div className={styles.formGrid}>
                <label>
                  SKU
                  <input
                    required
                    maxLength={100}
                    value={form.sku}
                    onChange={(event) => updateForm("sku", event.target.value)}
                  />
                </label>

                <label>
                  Category
                  <select
                    required
                    value={form.category_id}
                    onChange={(event) =>
                      updateForm("category_id", event.target.value)
                    }
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Slug
                <input
                  value={form.slug}
                  placeholder="Leave blank to generate from product name"
                  onChange={(event) => updateForm("slug", event.target.value)}
                />
              </label>

              <div className={styles.imageUploadSection}>
                <span className={styles.imageUploadLabel}>
                  Product image
                </span>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelection}
                  disabled={saving}
                  hidden
                />

                <button
                  type="button"
                  className={styles.imageUploadButton}
                  onClick={() => imageInputRef.current?.click()}
                  disabled={saving}
                >
                  {selectedImage ? (
                    <>
                      <Upload size={16} />
                      Choose another image
                    </>
                  ) : (
                    <>
                      <ImagePlus size={16} />
                      {editingProduct ? "Replace image" : "Select image"}
                    </>
                  )}
                </button>

                <span className={styles.imageUploadHint}>
                  JPEG, PNG or WebP. Maximum file size: 5 MB.
                  {selectedImage && ` Selected: ${selectedImage.name}`}
                </span>

                {(previewUrl || form.image_url) && (
                  <div className={styles.imagePreview}>
                    <Image
                      src={previewUrl || form.image_url}
                      alt="Product image preview"
                      fill
                      unoptimized
                      sizes="220px"
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                )}

                {uploading && (
                  <span className={styles.uploadStatus}>
                    <RefreshCw size={14} />
                    {uploadStatus}
                  </span>
                )}
              </div>

              <label>
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                />
              </label>

              <div className={styles.formGrid}>
                <label>
                  Price (₦)
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      updateForm("price", event.target.value)
                    }
                  />
                </label>

                <label>
                  Old price (₦)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.old_price}
                    onChange={(event) =>
                      updateForm("old_price", event.target.value)
                    }
                  />
                </label>
              </div>

              {editingProduct ? (
                <div className={styles.stockNotice}>
                  Current stock:{" "}
                  <strong>{editingProduct.stock_quantity}</strong>. Stock
                  adjustments are handled in Inventory Management.
                </div>
              ) : (
                <label>
                  Initial stock quantity
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={!form.track_inventory}
                    value={form.stock_quantity}
                    onChange={(event) =>
                      updateForm("stock_quantity", event.target.value)
                    }
                  />
                </label>
              )}

              <label>
                Low-stock alert threshold
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.low_stock_threshold}
                  onChange={(event) =>
                    updateForm("low_stock_threshold", event.target.value)
                  }
                />
              </label>

              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={form.track_inventory}
                  onChange={(event) =>
                    updateForm("track_inventory", event.target.checked)
                  }
                />
                Track inventory for this product
              </label>

              {actionError && (
                <div className={styles.error}>{actionError}</div>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving || uploading}
                >
                  {uploading
                    ? "Uploading image..."
                    : saving
                      ? "Saving..."
                      : editingProduct
                        ? "Save changes"
                        : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
