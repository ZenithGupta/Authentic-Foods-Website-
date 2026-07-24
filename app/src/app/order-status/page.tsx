"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { load } from "@cashfreepayments/cashfree-js";

interface OrderItem {
  id: string;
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
  orderDate: string;
  items: OrderItem[];
}

function OrderStatusContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [payLoading, setPayLoading] = useState(false);

  useEffect(() => {
    if (!orderId) {
      setError("No order ID provided.");
      setLoading(false);
      return;
    }

    verifyPayment(orderId);
  }, [orderId]);

  async function verifyPayment(id: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/payments/verify?order_id=${id}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to verify order");
      }

      setOrder(data.order);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSimulatePayment(success: boolean) {
    if (!orderId) return;
    setSimulating(true);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, simulateSuccess: success }),
      });
      const data = await res.json();
      if (data.order) {
        setOrder(data.order);
      }
    } catch (err) {
      console.error("Simulation error", err);
    } finally {
      setSimulating(false);
    }
  }

  async function handlePayWithCashfree() {
    if (!orderId) return;
    setPayLoading(true);
    try {
      const res = await fetch("/api/payments/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await res.json();
      if (!res.ok || !data.paymentSessionId) {
        alert(data.error || "Failed to start Cashfree checkout session");
        return;
      }

      if (data.isSimulator) {
        alert("Notice: Real Cashfree API keys (CASHFREE_APP_ID & CASHFREE_SECRET_KEY) are missing in your .env file.\n\nPlease add them to test the live Cashfree popup, or use the Test Simulator buttons below!");
        return;
      }

      const cashfree = await load({
        mode: "sandbox",
      });

      await cashfree.checkout({
        paymentSessionId: data.paymentSessionId,
        redirectTarget: "_modal",
      });

      // Poll/re-verify payment status after checkout
      setTimeout(() => {
        verifyPayment(orderId);
      }, 3000);
    } catch (err: any) {
      console.error("Cashfree SDK Error:", err);
      alert("Cashfree SDK Error: " + err.message);
    } finally {
      setPayLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[var(--color-text-muted)] font-medium">Verifying your payment...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] p-4">
        <div className="bg-white rounded-2xl p-8 border border-red-200 text-center max-w-md w-full shadow-lg">
          <div className="text-4xl mb-3">⚠️</div>
          <h2 className="text-xl font-bold text-red-600 mb-2">Order Not Found</h2>
          <p className="text-gray-600 text-sm mb-6">{error || "Could not retrieve order details."}</p>
          <Link
            href="/"
            className="inline-block bg-[var(--color-primary)] text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-[var(--color-primary-dark)] transition-all"
          >
            Return to Menu
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = order.paymentStatus === "paid";
  const isFailed = order.paymentStatus === "failed";

  return (
    <div className="min-h-screen bg-[var(--color-bg)] py-8 px-4">
      <div className="max-w-xl mx-auto">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <Link href="/" className="text-2xl font-bold text-[var(--color-primary)] inline-block mb-1">
            🍛 Authentic Foods
          </Link>
          <p className="text-xs text-[var(--color-text-muted)]">Order Receipt & Status</p>
        </div>

        {/* Status Card */}
        <div className="bg-white rounded-3xl border border-[var(--color-border)] shadow-xl overflow-hidden mb-6">
          <div
            className={`p-6 text-center border-b ${
              isPaid
                ? "bg-green-50 border-green-100"
                : isFailed
                ? "bg-red-50 border-red-100"
                : "bg-amber-50 border-amber-100"
            }`}
          >
            <div className="text-4xl mb-2">
              {isPaid ? "✅" : isFailed ? "❌" : "⏳"}
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 mb-1">
              {isPaid
                ? "Order Confirmed & Paid!"
                : isFailed
                ? "Payment Failed"
                : "Payment Pending"}
            </h1>
            <p className="text-sm text-gray-600">
              Order ID: <span className="font-mono font-medium">{order.id}</span>
            </p>
          </div>

          <div className="p-6 space-y-6">
            {/* Customer Details */}
            <div className="bg-gray-50 rounded-2xl p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Customer Name</span>
                <span className="font-semibold text-gray-900">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Contact Number</span>
                <span className="font-semibold text-gray-900">{order.customerContact}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Date</span>
                <span className="text-gray-700">{new Date(order.orderDate).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Fulfillment Status</span>
                <span
                  className={`font-semibold ${
                    order.isFulfilled ? "text-green-600" : "text-amber-600"
                  }`}
                >
                  {order.isFulfilled ? "Completed / Delivered" : "In Kitchen Preparation"}
                </span>
              </div>
            </div>

            {/* Proof of Payment Details */}
            {isPaid && (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-sm space-y-2">
                <h3 className="font-bold text-green-900 text-xs uppercase tracking-wider mb-1">
                  🔒 Proof of Payment
                </h3>
                {order.cfPaymentId && (
                  <div className="flex justify-between">
                    <span className="text-green-700">Cashfree Payment ID</span>
                    <span className="font-mono text-green-900 font-medium">{order.cfPaymentId}</span>
                  </div>
                )}
                {order.bankReference && (
                  <div className="flex justify-between">
                    <span className="text-green-700">Bank Reference (UTR)</span>
                    <span className="font-mono text-green-900 font-medium">{order.bankReference}</span>
                  </div>
                )}
              </div>
            )}

            {/* Test Payment Simulator & Cashfree Gateway Banner if Pending */}
            {!isPaid && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-amber-900 mb-1">💳 Complete Online Payment</h3>
                  <p className="text-amber-700 text-xs">
                    Pay securely using Cashfree (UPI, Credit/Debit Card, Netbanking).
                  </p>
                </div>

                <button
                  onClick={handlePayWithCashfree}
                  disabled={payLoading}
                  className="w-full bg-[var(--color-primary)] text-white py-3 rounded-xl text-sm font-bold shadow-md hover:bg-[var(--color-primary-dark)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>🔒</span>
                  <span>{payLoading ? "Opening Cashfree Gateway..." : "Pay Now via Cashfree Popup"}</span>
                </button>

                <div className="pt-2 border-t border-amber-200/60">
                  <p className="text-amber-800 text-[11px] font-semibold mb-2">
                    🧪 Test Environment Simulation
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSimulatePayment(true)}
                      disabled={simulating}
                      className="flex-1 bg-green-600 text-white py-2 rounded-xl text-xs font-semibold hover:bg-green-700 transition-all disabled:opacity-50"
                    >
                      Simulate Paid (UPI)
                    </button>
                    <button
                      onClick={() => handleSimulatePayment(false)}
                      disabled={simulating}
                      className="flex-1 bg-red-600 text-white py-2 rounded-xl text-xs font-semibold hover:bg-red-700 transition-all disabled:opacity-50"
                    >
                      Simulate Failed
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Itemized Receipt */}
            <div>
              <h3 className="font-bold text-gray-900 mb-3 text-sm">Ordered Items</h3>
              <div className="divide-y divide-gray-100 border-t border-b border-gray-100">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3 flex justify-between items-center text-sm">
                    <div>
                      <span className="font-medium text-gray-900">{item.itemName}</span>
                      <span className="text-gray-400 text-xs block">
                        ₹{item.itemPrice} × {item.quantity}
                      </span>
                    </div>
                    <span className="font-semibold text-gray-900">
                      ₹{item.itemPrice * item.quantity}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-4 text-base font-bold">
                <span>Total Amount Paid</span>
                <span className="text-[var(--color-primary)] text-xl">₹{order.totalAmount}</span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
            <Link
              href="/"
              className="inline-block bg-[var(--color-primary)] text-white px-8 py-3 rounded-xl font-semibold shadow-md hover:bg-[var(--color-primary-dark)] transition-all active:scale-95 text-sm"
            >
              Order More Food 🍛
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <OrderStatusContent />
    </Suspense>
  );
}
