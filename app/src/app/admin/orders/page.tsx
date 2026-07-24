"use client";

import { useState, useEffect, useCallback } from "react";
import { downloadOrdersPDF, shareOrdersPDFToWhatsApp } from "@/lib/pdf";

interface OrderItem {
  id?: string;
  menuItemId?: string;
  itemName: string;
  itemPrice: number;
  quantity: number;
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
  items: OrderItem[];
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState<"today" | "all">("today");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Form State
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"pending" | "paid" | "failed">("paid");
  const [bankReference, setBankReference] = useState("");
  const [isFulfilled, setIsFulfilled] = useState(false);
  const [selectedItems, setSelectedItems] = useState<{ itemName: string; itemPrice: number; quantity: number }[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/orders?date=${filterDate}`);
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  }, [filterDate]);

  const fetchMenuItems = useCallback(async () => {
    try {
      const res = await fetch("/api/menu?all=true");
      const data = await res.json();
      setMenuItems(data);
    } catch (err) {
      console.error("Failed to fetch menu items:", err);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchMenuItems();
  }, [fetchOrders, fetchMenuItems]);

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
    } catch (err) {
      console.error("Failed to delete order", err);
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
        customerName,
        customerContact,
        paymentStatus,
        bankReference,
        isFulfilled,
        items: selectedItems,
        totalAmount: calculatedTotal,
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
    } catch (err) {
      console.error("Error saving order:", err);
    } finally {
      setSaving(false);
    }
  }

  const pendingOrders = orders.filter((o) => !o.isFulfilled);
  const fulfilledOrders = orders.filter((o) => o.isFulfilled);
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div>
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders Dashboard</h1>
          <p className="text-xs text-gray-500 mt-1">
            {orders.length} total orders ({pendingOrders.length} pending fulfillment) • Revenue: ₹
            {totalRevenue}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Date Filter Tabs */}
          <div className="bg-gray-200 p-1 rounded-xl flex text-xs font-semibold">
            <button
              onClick={() => setFilterDate("today")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterDate === "today"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Today&apos;s Orders
            </button>
            <button
              onClick={() => setFilterDate("all")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterDate === "all"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              All Orders
            </button>
          </div>

          {/* PDF & Export Actions */}
          <button
            onClick={() => downloadOrdersPDF(orders, filterDate === "today" ? "Today" : "All Dates")}
            disabled={orders.length === 0}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
            title="Download Order Summary PDF"
          >
            <span>📄</span>
            <span>PDF Export</span>
          </button>

          <button
            onClick={() => shareOrdersPDFToWhatsApp(orders, filterDate === "today" ? "Today" : "All Dates")}
            disabled={orders.length === 0}
            className="bg-green-100 hover:bg-green-200 text-green-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
            title="Share PDF Summary to WhatsApp"
          >
            <span>💬</span>
            <span>Share WhatsApp</span>
          </button>

          <button
            onClick={openCreateModal}
            className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--color-primary-dark)] transition-all shadow-sm active:scale-95"
          >
            + Create Manual Order
          </button>
        </div>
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
            {filterDate === "today"
              ? "No preorders placed today yet."
              : "No orders recorded in the system."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending Orders Section */}
          {pendingOrders.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-700 mb-3 flex items-center gap-2">
                <span>⏳ Orders to Prepare / Fulfill</span>
                <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-bold">
                  {pendingOrders.length}
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onToggleFulfillment={toggleFulfillment}
                    onEdit={openEditModal}
                    onDelete={handleDeleteOrder}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Fulfilled Orders Section (Greyed out / Distinguish) */}
          {fulfilledOrders.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-2">
                <span>✅ Fulfilled Orders</span>
                <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full font-bold">
                  {fulfilledOrders.length}
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
                {fulfilledOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onToggleFulfillment={toggleFulfillment}
                    onEdit={openEditModal}
                    onDelete={handleDeleteOrder}
                  />
                ))}
              </div>
            </div>
          )}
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
    </div>
  );
}

function OrderCard({
  order,
  onToggleFulfillment,
  onEdit,
  onDelete,
}: {
  order: Order;
  onToggleFulfillment: (o: Order) => void;
  onEdit: (o: Order) => void;
  onDelete: (id: string) => void;
}) {
  const isPaid = order.paymentStatus === "paid";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        {/* Top bar with Source & Status */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              isPaid ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
            }`}
          >
            {isPaid ? "PAID" : "UNPAID"}
          </span>

          <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
            {order.orderSource}
          </span>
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
