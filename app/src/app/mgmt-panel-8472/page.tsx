"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getCompanyOrDefault } from "@/lib/company";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}

interface FormData {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  isAvailable: boolean;
}

const emptyForm: FormData = {
  name: "",
  description: "",
  price: "",
  imageUrl: "",
  isAvailable: true,
};

function AdminMenuContent() {
  const searchParams = useSearchParams();
  const companyId = getCompanyOrDefault(searchParams.get("company"));

  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [togglingOrders, setTogglingOrders] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.imageUrl) {
        setForm((f) => ({ ...f, imageUrl: data.imageUrl }));
      }
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploadingImage(false);
    }
  }

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch(`/api/menu?all=true&company=${companyId}`);
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch menu:", error);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/settings?company=${companyId}`);
      const data = await res.json();
      setAcceptingOrders(data.acceptingOrders);
    } catch (error) {
      console.error("Failed to fetch settings:", error);
    }
  }, [companyId]);

  useEffect(() => {
    fetchItems();
    fetchSettings();
  }, [fetchItems, fetchSettings]);

  async function toggleOrders() {
    setTogglingOrders(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptingOrders: !acceptingOrders, companyId }),
      });
      const data = await res.json();
      setAcceptingOrders(data.acceptingOrders);
    } catch (error) {
      console.error("Failed to toggle orders:", error);
    } finally {
      setTogglingOrders(false);
    }
  }

  async function handleCreateNewBatch() {
    if (!confirm("Are you sure you want to close the current batch and create a new one?")) return;
    try {
      const res = await fetch("/api/admin/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      if (res.ok) {
        alert("New batch created successfully!");
      }
    } catch (e) {
      console.error("Failed to create new batch", e);
      alert("Failed to create new batch.");
    }
  }

  function openAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEdit(item: MenuItem) {
    setForm({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
    });
    setEditingId(item.id);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.description || !form.price) return;

    setSaving(true);
    try {
      const url = editingId ? `/api/menu/${editingId}` : "/api/menu";
      const method = editingId ? "PUT" : "POST";

      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, companyId }),
      });

      closeForm();
      fetchItems();
    } catch (error) {
      console.error("Failed to save menu item:", error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this item?")) return;

    try {
      await fetch(`/api/menu/${id}`, { method: "DELETE" });
      fetchItems();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  }

  async function toggleAvailability(item: MenuItem) {
    try {
      await fetch(`/api/menu/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      fetchItems();
    } catch (error) {
      console.error("Failed to toggle availability:", error);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Header row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Menu Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {items.length} item{items.length !== 1 ? "s" : ""} total
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Accept/Stop Orders Toggle */}
          <button
            onClick={toggleOrders}
            disabled={togglingOrders}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              acceptingOrders
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-red-100 text-red-700 hover:bg-red-200"
            }`}
          >
            {acceptingOrders ? "✅ Accepting Orders" : "⏸️ Orders Paused"}
          </button>

          <button
            onClick={handleCreateNewBatch}
            className="flex-1 sm:flex-none bg-purple-100 text-purple-800 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-purple-200 transition-all shadow-sm active:scale-95"
          >
            📦 Create New Batch
          </button>

          <button
            onClick={openAdd}
            className="flex-1 sm:flex-none bg-[var(--color-primary)] text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-[var(--color-primary-dark)] transition-all active:scale-95 shadow-sm"
          >
            + Add Item
          </button>
        </div>
      </div>

      {/* Menu items list */}
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
              item.isAvailable
                ? "border-gray-200"
                : "border-gray-100 opacity-60"
            }`}
          >
            <div className="flex items-center gap-4 min-w-0 pr-4">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-gray-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0 text-xl font-bold">
                  🍲
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 truncate">
                    {item.name}
                  </span>
                  {!item.isAvailable && (
                    <span className="text-[10px] font-semibold bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                      Unavailable
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                  {item.description}
                </p>
                <p className="text-sm font-bold text-[var(--color-primary)] mt-1">
                  ₹{item.price}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => toggleAvailability(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  item.isAvailable
                    ? "bg-green-50 text-green-600 hover:bg-green-100"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
                title={
                  item.isAvailable ? "Mark unavailable" : "Mark available"
                }
              >
                {item.isAvailable ? "Available" : "Unavailable"}
              </button>
              <button
                onClick={() => openEdit(item)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(item.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🍽️</p>
            <p className="font-medium">No menu items yet</p>
            <p className="text-sm mt-1">Click &quot;+ Add Item&quot; to create your first dish</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold">
                {editingId ? "Edit Item" : "Add New Item"}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                  placeholder="e.g. Chicken Biryani"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Describe the dish..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                  placeholder="e.g. 220"
                  min="1"
                  step="1"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Photo (Upload from Device or URL)
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploadingImage}
                    className="text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-[var(--color-primary)] hover:file:bg-orange-100 cursor-pointer"
                  />
                  {uploadingImage && (
                    <span className="text-xs text-gray-400 animate-pulse">Uploading...</span>
                  )}
                </div>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, imageUrl: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  placeholder="Or paste image URL (e.g. https://...)"
                />
                {form.imageUrl && (
                  <div className="mt-2 w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                    <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isAvailable"
                  checked={form.isAvailable}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isAvailable: e.target.checked }))
                  }
                  className="w-4 h-4 rounded accent-[var(--color-primary)]"
                />
                <label
                  htmlFor="isAvailable"
                  className="text-sm text-gray-700"
                >
                  Available on menu
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 py-2 rounded-xl text-sm font-medium border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2 rounded-xl text-sm font-semibold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] transition-all disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AdminMenuContent />
    </Suspense>
  );
}
