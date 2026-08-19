"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { downloadOrdersPDF, shareOrdersPDFToWhatsApp } from "@/lib/pdf";
import { useSearchParams } from "next/navigation";
import { getCompanyOrDefault } from "@/lib/company";

interface OrderItem {
  id?: string;
  menuItemId?: string;
  itemName: string;
  itemPrice: number;
  quantity: number;
}

interface Batch {
  id: string;
  name: string;
  status: "open" | "closed";
  createdAt: string;
  closedAt?: string;
  totalOrders: number;
  paidCount: number;
  unpaidCount: number;
  totalRevenue: number;
}

interface Order {
  id: string;
  customerName: string;
  customerContact: string;
  totalAmount: number;
  paymentStatus: "pending" | "paid" | "failed";
  cfPaymentId?: string;
  bankReference?: string;
  isFulfilled: boolean;
  orderSource: string;
  orderDate: string;
  batchId?: string;
  batch?: { id: string; name: string; status: string };
  items: OrderItem[];
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const companyId = getCompanyOrDefault(searchParams.get("company"));

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>("current");
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "unpaid">("all");

  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [togglingOrders, setTogglingOrders] = useState(false);

  // Selection state for Unpaid Orders bulk deletion
  const [selectedUnpaidIds, setSelectedUnpaidIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Batch rename / edit modal state
  const [renamingBatch, setRenamingBatch] = useState<Batch | null>(null);
  const [newBatchName, setNewBatchName] = useState("");

  // Manual Order / Edit Order Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"pending" | "paid" | "failed">("paid");
  const [bankReference, setBankReference] = useState("");
  const [isFulfilled, setIsFulfilled] = useState(false);
  const [selectedItems, setSelectedItems] = useState<{ itemName: string; itemPrice: number; quantity: number }[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchBatches = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/batches?company=${companyId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setBatches(data);
      }
    } catch (err) {
      console.error("Failed to fetch batches:", err);
    }
  }, [companyId]);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const url = new URL("/api/admin/orders", window.location.origin);
      url.searchParams.set("company", companyId);
      if (selectedBatchId) url.searchParams.set("batchId", selectedBatchId);
      if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
      if (activeTab === "unpaid") {
        url.searchParams.set("paymentStatus", "unpaid");
      } else {
        url.searchParams.set("paymentStatus", "paid");
      }

      const res = await fetch(url.toString());
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedBatchId, searchQuery, activeTab, companyId]);

  const fetchMenuItems = useCallback(async () => {
    try {
      const res = await fetch(`/api/menu?all=true&company=${companyId}`);
      const data = await res.json();
      setMenuItems(data);
    } catch (err) {
      console.error("Failed to fetch menu items:", err);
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
    fetchBatches();
    fetchMenuItems();
    fetchSettings();
  }, [fetchBatches, fetchMenuItems, fetchSettings]);

  useEffect(() => {
    fetchOrders();
    setSelectedUnpaidIds([]);
  }, [fetchOrders]);

  const currentActiveBatch = batches.find((b) =>
    selectedBatchId === "current" ? b.status === "open" : b.id === selectedBatchId
  );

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

  async function toggleFulfillment(order: Order) {
    try {
      const newStatus = !order.isFulfilled;
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, isFulfilled: newStatus } : o))
      );

      await fetch(`/api/admin/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFulfilled: newStatus }),
      });
    } catch (err) {
      console.error("Failed to update fulfillment", err);
      fetchOrders();
    }
  }

  async function handleDeleteOrder(id: string) {
    if (!confirm("Are you sure you want to delete this order?")) return;

    try {
      await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setSelectedUnpaidIds((prev) => prev.filter((i) => i !== id));
      fetchBatches();
    } catch (err) {
      console.error("Failed to delete order", err);
    }
  }

  // Bulk Delete Unpaid Orders
  async function handleBulkDelete() {
    if (selectedUnpaidIds.length === 0) return;
    if (!confirm(`Delete ${selectedUnpaidIds.length} selected unpaid order(s)?`)) return;

    setBulkDeleting(true);
    try {
      await fetch("/api/admin/orders/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: selectedUnpaidIds }),
      });
      setOrders((prev) => prev.filter((o) => !selectedUnpaidIds.includes(o.id)));
      setSelectedUnpaidIds([]);
      fetchBatches();
    } catch (err) {
      console.error("Failed to bulk delete orders:", err);
    } finally {
      setBulkDeleting(false);
    }
  }

  // Batch Delete
  async function handleDeleteBatch(batchId: string, batchName: string) {
    if (!confirm(`Are you sure you want to delete "${batchName}" and ALL its orders? This action cannot be undone.`)) return;

    try {
      await fetch(`/api/admin/batches/${batchId}`, { method: "DELETE" });
      fetchBatches();
      setSelectedBatchId("current");
    } catch (err) {
      console.error("Failed to delete batch:", err);
    }
  }

  // Save Rename Batch
  async function handleSaveBatchName(e: React.FormEvent) {
    e.preventDefault();
    if (!renamingBatch || !newBatchName.trim()) return;

    try {
      await fetch(`/api/admin/batches/${renamingBatch.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBatchName.trim() }),
      });
      setRenamingBatch(null);
      setNewBatchName("");
      fetchBatches();
    } catch (err) {
      console.error("Failed to rename batch:", err);
    }
  }

  function openCreateModal() {
    setEditingOrder(null);
    setCustomerName("");
    setCustomerContact("");
    setPaymentStatus("paid");
    setBankReference("");
    setIsFulfilled(false);
    setSelectedItems([]);
    setShowModal(true);
  }

  function openEditModal(order: Order) {
    setEditingOrder(order);
    setCustomerName(order.customerName);
    setCustomerContact(order.customerContact);
    setPaymentStatus(order.paymentStatus);
    setBankReference(order.bankReference || "");
    setIsFulfilled(order.isFulfilled);
    setSelectedItems(
      order.items.map((i) => ({
        itemName: i.itemName,
        itemPrice: i.itemPrice,
        quantity: i.quantity,
      }))
    );
    setShowModal(true);
  }

  function addItemToForm(menuItem: MenuItem) {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.itemName === menuItem.name);
      if (existing) {
        return prev.map((i) =>
          i.itemName === menuItem.name ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { itemName: menuItem.name, itemPrice: menuItem.price, quantity: 1 }];
    });
  }

  function updateItemQty(index: number, qty: number) {
    setSelectedItems((prev) =>
      prev
        .map((item, idx) => (idx === index ? { ...item, quantity: qty } : item))
        .filter((item) => item.quantity > 0)
    );
  }

  const calculatedTotal = selectedItems.reduce(
    (sum, i) => sum + i.itemPrice * i.quantity,
    0
  );

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedItems.length === 0) {
      alert("Please add at least one item to the order.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        companyId,
        customerName,
        customerContact,
        paymentStatus,
        bankReference,
        isFulfilled,
        items: selectedItems,
        totalAmount: calculatedTotal,
        batchId: selectedBatchId !== "all" && selectedBatchId !== "current" ? selectedBatchId : undefined,
      };

      if (editingOrder) {
        await fetch(`/api/admin/orders/${editingOrder.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/admin/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      setShowModal(false);
      fetchOrders();
      fetchBatches();
    } catch (err) {
      console.error("Error saving order:", err);
    } finally {
      setSaving(false);
    }
  }

  // Unpaid items filtering
  const unpaidOrdersList = orders.filter((o) => o.paymentStatus !== "paid");
  const isAllUnpaidSelected =
    unpaidOrdersList.length > 0 &&
    unpaidOrdersList.every((o) => selectedUnpaidIds.includes(o.id));

  function toggleSelectAllUnpaid() {
    if (isAllUnpaidSelected) {
      setSelectedUnpaidIds([]);
    } else {
      setSelectedUnpaidIds(unpaidOrdersList.map((o) => o.id));
    }
  }

  function toggleSelectUnpaidOrder(id: string) {
    setSelectedUnpaidIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  const pendingFulfillCount = orders.filter((o) => !o.isFulfilled).length;
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {orders.length} total orders ({orders.filter((o) => !o.isFulfilled).length} pending fulfillment) • Revenue: ₹
            {orders.filter((o) => o.paymentStatus === "paid").reduce((acc, curr) => acc + curr.totalAmount, 0)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <Link
            href={`/mgmt-panel-8472/reports?company=${companyId}&batchId=${selectedBatchId}`}
            className="flex-1 sm:flex-none bg-blue-50 hover:bg-blue-100 text-blue-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
            title="View item-wise order report page"
          >
            <span>📊</span>
            <span>Item Report</span>
          </Link>

          <button
            onClick={() =>
              downloadOrdersPDF(
                orders,
                currentActiveBatch ? currentActiveBatch.name : "All Orders"
              )
            }
            disabled={orders.length === 0}
            className="flex-1 sm:flex-none bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            title="Download Order Summary PDF"
          >
            <span>📄</span>
            <span>PDF Export</span>
          </button>

          <button
            onClick={() =>
              shareOrdersPDFToWhatsApp(
                orders,
                currentActiveBatch ? currentActiveBatch.name : "All Orders"
              )
            }
            disabled={orders.length === 0}
            className="flex-1 sm:flex-none bg-green-100 hover:bg-green-200 text-green-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            title="Share PDF Summary to WhatsApp"
          >
            <span>💬</span>
            <span>Share WhatsApp</span>
          </button>

          <button
            onClick={openCreateModal}
            className="w-full sm:w-auto bg-[var(--color-primary)] text-white px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-[var(--color-primary-dark)] transition-all shadow-sm active:scale-95"
          >
            + Create Manual Order
          </button>
        </div>
      </div>

      {/* Batch Selector & Search Bar Card */}
      <div className="bg-white rounded-3xl border border-gray-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Batch Dropdown Selector */}
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
              Batch:
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 font-semibold text-gray-800 text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
            >
              <option value="current">⚡ Current Open Batch</option>
              <option value="all">🌐 All Orders (Across Batches)</option>
            </select>
          </div>

          {/* Customer Search Bar */}
          <div className="flex-1 min-w-0">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-sm">
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer by Name or Phone..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Selected Batch Details & Batch Controls */}
        {currentActiveBatch && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-900 text-sm">{currentActiveBatch.name}</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  currentActiveBatch.status === "open"
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {currentActiveBatch.status.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setRenamingBatch(currentActiveBatch);
                  setNewBatchName(currentActiveBatch.name);
                }}
                className="text-blue-600 hover:bg-blue-50 px-2.5 py-1 rounded-lg font-semibold border border-blue-200 transition-colors"
              >
                ✏️ Edit Batch Name
              </button>
              <button
                onClick={() => handleDeleteBatch(currentActiveBatch.id, currentActiveBatch.name)}
                className="text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg font-semibold border border-red-200 transition-colors"
              >
                🗑️ Delete Batch
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs: Active / All Orders vs Unpaid Orders */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
        <div className="flex gap-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === "all"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Paid Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("unpaid")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === "unpaid"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <span>⚠️ Unpaid Orders</span>
            {unpaidOrdersList.length > 0 && (
              <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.2 rounded-full">
                {unpaidOrdersList.length}
              </span>
            )}
          </button>
        </div>

        {/* Unpaid Tab Bulk Actions */}
        {activeTab === "unpaid" && unpaidOrdersList.length > 0 && (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isAllUnpaidSelected}
                onChange={toggleSelectAllUnpaid}
                className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
              />
              <span>Select All</span>
            </label>

            {selectedUnpaidIds.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow transition-all active:scale-95 disabled:opacity-50"
              >
                {bulkDeleting ? "Deleting..." : `Delete Selected (${selectedUnpaidIds.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
          <div className="text-4xl mb-3">📦</div>
          <h3 className="font-bold text-gray-800 text-lg mb-1">No Orders Found</h3>
          <p className="text-gray-500 text-sm">
            {activeTab === "unpaid"
              ? "No unpaid or abandoned orders in this batch."
              : searchQuery
              ? `No orders matching "${searchQuery}".`
              : "No orders recorded in this batch."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === "unpaid" ? (
            /* Unpaid Orders Tab Layout */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {orders.map((order) => (
                <div key={order.id} className="relative">
                  <div className="absolute top-4 left-4 z-10">
                    <input
                      type="checkbox"
                      checked={selectedUnpaidIds.includes(order.id)}
                      onChange={() => toggleSelectUnpaidOrder(order.id)}
                      className="w-5 h-5 rounded accent-amber-600 cursor-pointer shadow-sm"
                    />
                  </div>
                  <OrderCard
                    order={order}
                    onToggleFulfillment={toggleFulfillment}
                    onEdit={openEditModal}
                    onDelete={handleDeleteOrder}
                    onViewInfo={setViewingOrder}
                    paddedForCheckbox
                  />
                </div>
              ))}
            </div>
          ) : (
            /* All Orders Tab Layout */
            <div className="space-y-8">
              {Array.from(new Set(orders.map(o => o.batch?.name || "Legacy / Unknown Batch"))).map(batchName => {
                const batchOrders = orders.filter(o => (o.batch?.name || "Legacy / Unknown Batch") === batchName);
                const pending = batchOrders.filter(o => !o.isFulfilled);
                const fulfilled = batchOrders.filter(o => o.isFulfilled);

                return (
                  <div key={batchName} className="bg-gray-50/50 p-4 sm:p-5 rounded-3xl border border-gray-100">
                    <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-gray-900">{batchName}</h3>
                        <span className="text-xs font-bold text-gray-500 bg-white px-3 py-1 rounded-full shadow-sm border border-gray-200">
                          {batchOrders.length} Orders
                        </span>
                      </div>
                      {(() => {
                        const matchedBatch = batches.find(b => b.name === batchName);
                        if (matchedBatch) {
                          return (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setRenamingBatch(matchedBatch);
                                  setNewBatchName(matchedBatch.name);
                                }}
                                className="text-xs text-blue-600 hover:bg-blue-50 px-2.5 py-1 rounded-lg font-semibold border border-blue-200 transition-colors"
                              >
                                ✏️ Rename
                              </button>
                              <button
                                onClick={() => handleDeleteBatch(matchedBatch.id, matchedBatch.name)}
                                className="text-xs text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg font-semibold border border-red-200 transition-colors"
                              >
                                🗑️ Delete Batch
                              </button>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    {/* Pending Fulfillment Section */}
                    {pending.length > 0 && (
                      <div className="mb-6">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-3 flex items-center gap-2">
                          <span>⏳ Orders to Prepare</span>
                          <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-bold">
                            {pending.length}
                          </span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {pending.map((order) => (
                            <OrderCard
                              key={order.id}
                              order={order}
                              onToggleFulfillment={toggleFulfillment}
                              onEdit={openEditModal}
                              onDelete={handleDeleteOrder}
                              onViewInfo={setViewingOrder}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Fulfilled Orders Section */}
                    {fulfilled.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-2">
                          <span>✅ Fulfilled Orders</span>
                          <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full font-bold">
                            {fulfilled.length}
                          </span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
                          {fulfilled.map((order) => (
                            <OrderCard
                              key={order.id}
                              order={order}
                              onToggleFulfillment={toggleFulfillment}
                              onEdit={openEditModal}
                              onDelete={handleDeleteOrder}
                              onViewInfo={setViewingOrder}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Rename Batch Modal */}
      {renamingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-3">Rename Batch</h2>
            <form onSubmit={handleSaveBatchName} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Batch Name
                </label>
                <input
                  type="text"
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-medium focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRenamingBatch(null)}
                  className="flex-1 py-2.5 rounded-xl border text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-dark)]"
                >
                  Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Order / Edit Order Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold">
                {editingOrder ? "Edit Order Details" : "Create Manual Order"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border text-sm"
                  placeholder="e.g. Anish Sharma"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Contact Number *
                </label>
                <input
                  type="tel"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border text-sm"
                  placeholder="10-digit mobile number"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e: any) => setPaymentStatus(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border text-sm bg-white"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                    Fulfillment Status
                  </label>
                  <select
                    value={isFulfilled ? "true" : "false"}
                    onChange={(e) => setIsFulfilled(e.target.value === "true")}
                    className="w-full px-3.5 py-2 rounded-xl border text-sm bg-white"
                  >
                    <option value="false">Pending</option>
                    <option value="true">Fulfilled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Proof of Payment Ref / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                  placeholder="e.g. UTR9876543210"
                />
              </div>

              {/* Item Selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-2">
                  Add Items to Order
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {menuItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addItemToForm(item)}
                      className="bg-orange-50 hover:bg-orange-100 text-[var(--color-primary)] text-xs font-semibold px-3 py-1.5 rounded-lg border border-orange-200 transition-colors"
                    >
                      + {item.name} (₹{item.price})
                    </button>
                  ))}
                </div>

                {/* Selected items list */}
                <div className="border border-gray-200 rounded-2xl divide-y divide-gray-100 bg-gray-50/50">
                  {selectedItems.length === 0 ? (
                    <p className="p-4 text-xs text-gray-400 text-center">
                      No items added yet. Click above to add items.
                    </p>
                  ) : (
                    selectedItems.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-center justify-between text-sm">
                        <div>
                          <span className="font-medium text-gray-900">{item.itemName}</span>
                          <span className="text-gray-500 text-xs block">₹{item.itemPrice} each</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateItemQty(idx, item.quantity - 1)}
                            className="w-6 h-6 rounded border bg-white text-xs font-bold"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-semibold text-xs">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItemQty(idx, item.quantity + 1)}
                            className="w-6 h-6 rounded border bg-white text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center bg-orange-50 p-4 rounded-xl">
                <span className="text-sm font-bold text-gray-700">Total Order Amount</span>
                <span className="text-xl font-extrabold text-[var(--color-primary)]">
                  ₹{calculatedTotal}
                </span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-dark)] transition-all disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingOrder ? "Save Changes" : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Order Info Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-900">Order Details</h2>
              <button
                onClick={() => setViewingOrder(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none"
              >
                ×
              </button>
            </div>
            
            <div className="p-5 space-y-4 overflow-y-auto max-h-[70vh]">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-gray-900">{viewingOrder.customerName}</p>
                <p className="text-xs text-gray-500 font-mono">📞 {viewingOrder.customerContact}</p>
                <p className="text-xs text-gray-500">Order ID: <span className="font-mono">{viewingOrder.id}</span></p>
                {viewingOrder.orderDate && (
                  <p className="text-xs text-gray-500">Date: {new Date(viewingOrder.orderDate).toLocaleString()}</p>
                )}
              </div>

              <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 font-medium">Payment Status</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${viewingOrder.paymentStatus === "paid" ? "bg-green-100 text-green-700" : viewingOrder.paymentStatus === "failed" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                    {viewingOrder.paymentStatus.toUpperCase()}
                  </span>
                </div>
                {viewingOrder.cfPaymentId && (
                  <div className="flex justify-between items-center border-t border-gray-200 pt-2">
                    <span className="text-gray-600">Gateway Ref</span>
                    <span className="font-mono font-medium text-xs bg-white px-2 py-1 rounded border shadow-sm">{viewingOrder.cfPaymentId}</span>
                  </div>
                )}
                {viewingOrder.bankReference && (
                  <div className="flex justify-between items-center border-t border-gray-200 pt-2">
                    <span className="text-gray-600">UTR / Bank Ref</span>
                    <span className="font-mono font-medium text-xs bg-white px-2 py-1 rounded border shadow-sm break-all max-w-[150px] text-right">{viewingOrder.bankReference}</span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Order Items</h3>
                <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden text-sm">
                  {viewingOrder.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex justify-between bg-white">
                      <span>{item.quantity}× {item.itemName}</span>
                      <span className="font-medium">₹{item.itemPrice * item.quantity}</span>
                    </div>
                  ))}
                  <div className="p-3 bg-gray-50 flex justify-between font-bold">
                    <span>Total Amount</span>
                    <span className="text-[var(--color-primary)]">₹{viewingOrder.totalAmount}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button 
                onClick={() => setViewingOrder(null)}
                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-xl text-sm font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderCard({
  order,
  onToggleFulfillment,
  onEdit,
  onDelete,
  onViewInfo,
  paddedForCheckbox = false,
}: {
  order: Order;
  onToggleFulfillment: (o: Order) => void;
  onEdit: (o: Order) => void;
  onDelete: (id: string) => void;
  onViewInfo: (o: Order) => void;
  paddedForCheckbox?: boolean;
}) {
  const isPaid = order.paymentStatus === "paid";

  return (
    <div className={`bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${paddedForCheckbox ? "pl-12" : ""}`}>
      <div>
        {/* Top bar with Source & Status */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              isPaid
                ? "bg-green-100 text-green-700"
                : order.paymentStatus === "failed"
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {order.paymentStatus.toUpperCase()}
          </span>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => onViewInfo(order)} 
              className="text-gray-500 hover:bg-gray-100 w-7 h-7 rounded-full flex items-center justify-center transition-colors"
              title="View full details & proof"
            >
              ℹ️
            </button>
            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
              {order.orderSource}
            </span>
          </div>
        </div>

        {/* Customer Info */}
        <h3 className="font-bold text-gray-900 text-base">{order.customerName}</h3>
        <p className="text-xs text-gray-500 font-mono mb-3">📞 {order.customerContact}</p>

        {/* Items List */}
        <div className="border-t border-b border-gray-100 py-3 my-3 space-y-1 text-xs">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-gray-700">
              <span>
                {item.quantity}× {item.itemName}
              </span>
              <span className="font-medium">₹{item.itemPrice * item.quantity}</span>
            </div>
          ))}
        </div>

        {/* Amount & Proof */}
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs text-gray-500">Total Amount</span>
          <span className="text-base font-extrabold text-[var(--color-primary)]">
            ₹{order.totalAmount}
          </span>
        </div>

        {order.bankReference && (
          <p className="text-[11px] text-gray-500 font-mono bg-gray-50 p-2 rounded-lg truncate">
            Ref/UTR: {order.bankReference}
          </p>
        )}
      </div>

      {/* Action Footer */}
      <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2 mt-2">
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={order.isFulfilled}
            onChange={() => onToggleFulfillment(order)}
            className="w-4 h-4 rounded accent-green-600"
          />
          <span className={order.isFulfilled ? "text-green-600" : "text-gray-600"}>
            {order.isFulfilled ? "Fulfilled ✓" : "Mark Fulfilled"}
          </span>
        </label>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(order)}
            className="text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded font-medium"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(order.id)}
            className="text-xs text-red-600 hover:bg-red-50 px-2 py-1 rounded font-medium"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
