"use client";

import { useState, useEffect } from "react";
import { CompanyId } from "@/lib/company";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export default function OrderingPage({
  companyId,
  basePath,
}: {
  companyId: CompanyId;
  basePath: string;
}) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [acceptingOrders, setAcceptingOrders] = useState(true);

  const [viewingItemDetails, setViewingItemDetails] = useState<MenuItem | null>(null);

  // Checkout state
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    fetchMenu();
    fetchSettings();
  }, []);

  async function fetchMenu() {
    try {
      const res = await fetch(`/api/menu?company=${companyId}`);
      const data = await res.json();
      setMenuItems(data);
    } catch (error) {
      console.error("Failed to fetch menu:", error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSettings() {
    try {
      const res = await fetch(`/api/settings?company=${companyId}`);
      const data = await res.json();
      setAcceptingOrders(data.acceptingOrders);
    } catch (error) {
      console.error("Failed to fetch settings:", error);
    }
  }

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === item.id
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  }

  function updateQuantity(itemId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItem.id === itemId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  }

  function getCartQuantity(itemId: string): number {
    return cart.find((c) => c.menuItem.id === itemId)?.quantity || 0;
  }

  const totalAmount = cart.reduce(
    (sum, c) => sum + c.menuItem.price * c.quantity,
    0
  );
  const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError("");
    setSubmittingOrder(true);

    try {
      const payload = {
        companyId,
        customerName,
        customerContact,
        totalAmount,
        items: cart.map((c) => ({
          menuItemId: c.menuItem.id,
          itemName: c.menuItem.name,
          quantity: c.quantity,
        })),
      };

      // 1. Create order
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to place order");
      }

      const orderId = data.order.id;

      // 2. Create Cashfree payment session
      const sessionRes = await fetch("/api/payments/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const sessionData = await sessionRes.json();

      if (!sessionRes.ok) {
        throw new Error(sessionData.error || "Failed to initiate payment session");
      }

      // Clear cart
      setCart([]);

      // Redirect to Order Status & Payment gateway page
      window.location.href = `${basePath}/order-status?order_id=${orderId}`;
    } catch (err: any) {
      setCheckoutError(err.message);
      setSubmittingOrder(false);
    }
  }

  function closeCheckout() {
    setShowCheckout(false);
    setCheckoutError("");
    setOrderSuccess(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[var(--color-text-muted)]">Loading menu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-[var(--color-border)]">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-primary)]" style={{ letterSpacing: "-0.02em" }}>
              🍛 Authentic Parathas
            </h1>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              Fresh homemade food, made with love
            </p>
          </div>
          {totalItems > 0 && (
            <a
              href="#cart-summary"
              className="relative bg-[var(--color-primary)] text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg hover:bg-[var(--color-primary-dark)] transition-all active:scale-95"
            >
              🛒 ₹{totalAmount}
              <span className="absolute -top-2 -right-2 bg-white text-[var(--color-primary)] w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center shadow">
                {totalItems}
              </span>
            </a>
          )}
        </div>
      </header>

      {/* Closed Banner */}
      {!acceptingOrders && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-center">
          <p className="text-amber-800 font-medium text-sm">
            ⏸️ Not accepting orders right now — check back later!
          </p>
        </div>
      )}

      {/* Menu Grid */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        <h2 className="text-lg font-semibold text-[var(--color-text)] mb-4">
          Today&apos;s Menu
        </h2>

        {menuItems.length === 0 ? (
          <div className="text-center py-20 text-[var(--color-text-muted)]">
            <p className="text-4xl mb-3">🍽️</p>
            <p className="font-medium">No items available right now</p>
            <p className="text-sm mt-1">Check back soon for today&apos;s menu!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((item) => {
              const qty = getCartQuantity(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[var(--color-border)] overflow-hidden shadow-sm hover:shadow-md transition-shadow relative"
                >
                  {/* Top-right 'i' info button matching order card style */}
                  <button
                    type="button"
                    onClick={() => setViewingItemDetails(item)}
                    className="absolute top-3 right-3 z-10 w-6 h-6 rounded-md bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center shadow-sm transition-all active:scale-95"
                    title="View item details"
                  >
                    i
                  </button>

                  {/* Image placeholder */}
                  <div className="h-40 bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-5xl">🍛</span>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h3 className="font-semibold text-[var(--color-text)] leading-tight">
                        {item.name}
                      </h3>
                      <span className="text-[var(--color-primary)] font-bold whitespace-nowrap">
                        ₹{item.price}
                      </span>
                    </div>
                    <div className="mb-3">
                      <p className="text-sm text-[var(--color-text-muted)] line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    {/* Add to cart / quantity controls */}
                    {qty === 0 ? (
                      <button
                        onClick={() => addToCart(item)}
                        disabled={!acceptingOrders}
                        className="w-full py-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.97]
                          bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)]
                          disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
                      >
                        {acceptingOrders ? "Add to Order" : "Unavailable"}
                      </button>
                    ) : (
                      <div className="flex items-center justify-between bg-orange-50 rounded-xl p-1">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-9 h-9 rounded-lg bg-white text-[var(--color-primary)] font-bold shadow-sm hover:bg-orange-100 transition-colors"
                        >
                          −
                        </button>
                        <span className="font-bold text-[var(--color-primary)]">
                          {qty}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-9 h-9 rounded-lg bg-white text-[var(--color-primary)] font-bold shadow-sm hover:bg-orange-100 transition-colors"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cart Summary */}
        {cart.length > 0 && (
          <div
            id="cart-summary"
            className="mt-8 bg-white rounded-2xl border border-[var(--color-border)] shadow-lg overflow-hidden"
          >
            <div className="p-5 border-b border-[var(--color-border)]">
              <h3 className="font-bold text-lg">Your Order</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {cart.map((c) => (
                <div
                  key={c.menuItem.id}
                  className="px-5 py-3 flex items-center justify-between"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {c.menuItem.name}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      ₹{c.menuItem.price} × {c.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-sm">
                      ₹{c.menuItem.price * c.quantity}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQuantity(c.menuItem.id, -1)}
                        className="w-7 h-7 rounded-lg border text-xs font-bold hover:bg-gray-50 transition-colors"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-medium">
                        {c.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(c.menuItem.id, 1)}
                        className="w-7 h-7 rounded-lg border text-xs font-bold hover:bg-gray-50 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-5 bg-orange-50/50 flex items-center justify-between">
              <div>
                <p className="text-sm text-[var(--color-text-muted)]">Total</p>
                <p className="text-xl font-bold text-[var(--color-primary)]">
                  ₹{totalAmount}
                </p>
              </div>
              <button
                disabled={!acceptingOrders}
                onClick={() => setShowCheckout(true)}
                className="bg-[var(--color-primary)] text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-[var(--color-primary-dark)] transition-all active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {acceptingOrders ? "Proceed to Checkout →" : "Orders Closed"}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] mt-12 py-6 text-center text-xs text-[var(--color-text-muted)]">
        <p>© 2026 Authentic Parathas. Made with ❤️</p>
      </footer>

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold">Checkout</h2>
              {!orderSuccess && (
                <button
                  onClick={closeCheckout}
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none"
                >
                  ×
                </button>
              )}
            </div>

            {orderSuccess ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                  ✓
                </div>
                <h3 className="text-xl font-bold mb-2">Order Confirmed!</h3>
                <p className="text-gray-600 mb-6">
                  Thank you for ordering from Authentic Parathas. Your food is being prepared.
                </p>
                <button
                  onClick={closeCheckout}
                  className="w-full bg-[var(--color-primary)] text-white py-3 rounded-xl font-semibold hover:bg-[var(--color-primary-dark)] transition-all"
                >
                  Back to Menu
                </button>
              </div>
            ) : (
              <form onSubmit={submitOrder} className="p-5 space-y-4">
                {checkoutError && (
                  <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                    {checkoutError}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Number *
                  </label>
                  <input
                    type="tel"
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    required
                    placeholder="10-digit mobile number"
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit mobile number"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all"
                  />
                </div>
                
                <div className="bg-orange-50 p-4 rounded-xl mt-6">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-gray-600">Total to pay</span>
                    <span className="text-xl font-bold text-[var(--color-primary)]">₹{totalAmount}</span>
                  </div>
                  <p className="text-xs text-orange-600">Payment will be integrated in Phase 3.</p>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="w-full bg-[var(--color-primary)] text-white py-3 rounded-xl font-semibold shadow-lg hover:bg-[var(--color-primary-dark)] transition-all active:scale-95 disabled:opacity-70 disabled:cursor-wait"
                  >
                    {submittingOrder ? "Processing..." : `Place Order • ₹${totalAmount}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* Item Details Pop-up Modal */}
      {viewingItemDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-900">{viewingItemDetails.name}</h2>
              <button
                onClick={() => setViewingItemDetails(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Image preview */}
              <div className="h-48 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center overflow-hidden">
                {viewingItemDetails.imageUrl ? (
                  <img
                    src={viewingItemDetails.imageUrl}
                    alt={viewingItemDetails.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-6xl">🍛</span>
                )}
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs uppercase font-bold text-gray-400 tracking-wider">Price</span>
                <span className="text-2xl font-extrabold text-[var(--color-primary)]">₹{viewingItemDetails.price}</span>
              </div>

              <div>
                <h3 className="text-xs uppercase font-bold text-gray-500 mb-1">Description</h3>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {viewingItemDetails.description}
                </p>
              </div>

              {/* Add to order inside modal */}
              {(() => {
                const qty = getCartQuantity(viewingItemDetails.id);
                return (
                  <div className="pt-3 border-t border-gray-100">
                    {qty === 0 ? (
                      <button
                        onClick={() => addToCart(viewingItemDetails)}
                        disabled={!acceptingOrders}
                        className="w-full py-3 rounded-xl text-sm font-semibold transition-all active:scale-[0.97]
                          bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)]
                          disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed shadow-md"
                      >
                        {acceptingOrders ? `Add to Order • ₹${viewingItemDetails.price}` : "Orders Closed"}
                      </button>
                    ) : (
                      <div className="flex items-center justify-between bg-orange-50 rounded-xl p-2">
                        <button
                          onClick={() => updateQuantity(viewingItemDetails.id, -1)}
                          className="w-10 h-10 rounded-lg bg-white text-[var(--color-primary)] font-bold shadow-sm hover:bg-orange-100 transition-colors"
                        >
                          −
                        </button>
                        <span className="font-bold text-lg text-[var(--color-primary)]">
                          {qty} in cart
                        </span>
                        <button
                          onClick={() => updateQuantity(viewingItemDetails.id, 1)}
                          className="w-10 h-10 rounded-lg bg-white text-[var(--color-primary)] font-bold shadow-sm hover:bg-orange-100 transition-colors"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
