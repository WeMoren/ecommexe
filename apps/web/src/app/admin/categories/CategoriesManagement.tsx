"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Tags,
  Package,
} from "lucide-react";
import styles from "./categories.module.css";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  product_count: number;
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
};

const emptyForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
};

export default function CategoriesManagement() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/categories`, {
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load categories.");
      }

      setCategories(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return categories;

    return categories.filter((category) =>
      [
        category.name,
        category.slug,
        category.description || "",
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [categories, search]);

  const totalProducts = categories.reduce(
    (total, category) => total + Number(category.product_count || 0),
    0
  );

  const openCreateForm = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setActionError("");
    setFormOpen(true);
  };

  const openEditForm = (category: Category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
    });
    setActionError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setActionError("");
  };

  const updateForm = (field: keyof CategoryForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();

    if (!name) {
      setActionError("Please enter a category name.");
      return;
    }

    const payload: Record<string, string> = {
      name,
      description: form.description.trim(),
    };

    if (form.slug.trim()) {
      payload.slug = form.slug.trim();
    }

    setSaving(true);
    setActionError("");

    try {
      const response = await fetch(
        editingCategory
          ? `${API_URL}/api/admin/categories/${editingCategory.id}`
          : `${API_URL}/api/admin/categories`,
        {
          method: editingCategory ? "PUT" : "POST",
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
        throw new Error(result.message || "Unable to save category.");
      }

      setFormOpen(false);
      setForm(emptyForm);
      setEditingCategory(null);
      await loadCategories();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    if (Number(category.product_count) > 0) return;

    const confirmed = window.confirm(
      `Delete "${category.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(category.id);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/categories/${category.id}`,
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
        throw new Error(result.message || "Unable to delete category.");
      }

      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete category."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className={styles.wrapper}>
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>
            <Tags size={20} />
          </div>
          <div>
            <span className={styles.summaryLabel}>Total categories</span>
            <strong>{categories.length}</strong>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>
            <Package size={20} />
          </div>
          <div>
            <span className={styles.summaryLabel}>Products assigned</span>
            <strong>{totalProducts}</strong>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>
        <label className={styles.searchBox}>
          <Search size={17} />
          <input
            type="search"
            placeholder="Search categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <button className={styles.primaryButton} onClick={openCreateForm}>
          <Plus size={17} />
          Add category
        </button>
      </div>

      <div className={styles.resultsBar}>
        <span>
          {filteredCategories.length}{" "}
          {filteredCategories.length === 1 ? "category" : "categories"}
        </span>

        <button
          className={styles.refreshButton}
          onClick={loadCategories}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.stateMessage}>Loading categories...</div>
        ) : filteredCategories.length === 0 ? (
          <div className={styles.emptyState}>
            <Tags size={32} />
            <strong>
              {search ? "No matching categories" : "No categories yet"}
            </strong>
            <p>
              {search
                ? "Try a different search term."
                : "Create your first category to organise your products."}
            </p>
            {!search && (
              <button
                className={styles.primaryButton}
                onClick={openCreateForm}
              >
                <Plus size={17} />
                Add category
              </button>
            )}
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Category</th>
                <th>Slug</th>
                <th>Description</th>
                <th>Products</th>
                <th>Date created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredCategories.map((category) => {
                const hasProducts = Number(category.product_count) > 0;

                return (
                  <tr key={category.id}>
                    <td>
                      <strong className={styles.categoryName}>
                        {category.name}
                      </strong>
                    </td>

                    <td>
                      <code className={styles.slug}>{category.slug}</code>
                    </td>

                    <td className={styles.descriptionCell}>
                      {category.description || "—"}
                    </td>

                    <td>
                      <span
                        className={
                          hasProducts
                            ? styles.productCount
                            : styles.emptyCount
                        }
                      >
                        {category.product_count}
                      </span>
                    </td>

                    <td>
                      {category.created_at
                        ? new Date(category.created_at).toLocaleDateString(
                            "en-NG",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }
                          )
                        : "—"}
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          className={styles.iconButton}
                          onClick={() => openEditForm(category)}
                          title="Edit category"
                          aria-label={`Edit ${category.name}`}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className={`${styles.iconButton} ${styles.dangerButton}`}
                          onClick={() => void deleteCategory(category)}
                          disabled={hasProducts || deletingId === category.id}
                          title={
                            hasProducts
                              ? "Reassign or remove this category's products before deleting it"
                              : "Delete category"
                          }
                          aria-label={`Delete ${category.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {formOpen && (
        <div className={styles.modalBackdrop}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-form-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="category-form-title">
                  {editingCategory ? "Edit category" : "Add category"}
                </h2>
                <p>
                  {editingCategory
                    ? "Update this category's information."
                    : "Create a category for organising your products."}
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

            <form onSubmit={saveCategory} className={styles.form}>
              <label>
                Category name
                <input
                  required
                  maxLength={100}
                  autoFocus
                  placeholder="e.g. Electronics"
                  value={form.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                />
              </label>

              <label>
                Slug
                <input
                  maxLength={120}
                  placeholder="Leave blank to generate automatically"
                  value={form.slug}
                  onChange={(event) => updateForm("slug", event.target.value)}
                />
                <span className={styles.fieldHint}>
                  Used in category URLs. Spaces and special characters will be
                  converted automatically.
                </span>
              </label>

              <label>
                Description
                <textarea
                  rows={4}
                  placeholder="Briefly describe this category (optional)"
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                />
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
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Save changes"
                      : "Create category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
