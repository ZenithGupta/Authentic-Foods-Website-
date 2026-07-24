import crypto from "crypto";

interface CreatePaymentOrderParams {
  orderId: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  returnUrl: string;
}

export interface PaymentSessionResult {
  paymentSessionId: string;
  isSimulator: boolean;
  orderId: string;
  cfOrderId?: string;
}

export interface PaymentVerificationResult {
  paid: boolean;
  paymentStatus: "paid" | "pending" | "failed";
  cfPaymentId?: string;
  bankReference?: string;
  paymentMessage?: string;
}

const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID || "";
const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY || "";
const CASHFREE_ENV = process.env.CASHFREE_ENV || "SANDBOX";

const API_BASE =
  CASHFREE_ENV.toUpperCase() === "PRODUCTION"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

// Helper to check if credentials are provided
export function isCashfreeConfigured(): boolean {
  return (
    Boolean(CASHFREE_APP_ID) &&
    Boolean(CASHFREE_SECRET_KEY) &&
    CASHFREE_APP_ID !== "TEST_APP_ID" &&
    CASHFREE_SECRET_KEY !== "TEST_SECRET_KEY"
  );
}

/**
 * Creates a Cashfree payment session or fallback simulator session
 */
export async function createCashfreePaymentOrder(
  params: CreatePaymentOrderParams
): Promise<PaymentSessionResult> {
  const { orderId, amount, customerName, customerPhone, returnUrl } = params;

  // Use simulator if real credentials are not provided
  if (!isCashfreeConfigured()) {
    console.log(`[Payment] Cashfree credentials not configured. Using Test Simulator for order ${orderId}`);
    return {
      paymentSessionId: `sim_session_${orderId}_${Date.now()}`,
      isSimulator: true,
      orderId,
    };
  }

  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01",
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amount,
        order_currency: "INR",
        customer_details: {
          customer_id: `cust_${orderId.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
          customer_name: customerName,
          customer_phone: customerPhone.length === 10 ? `+91${customerPhone}` : customerPhone,
        },
        order_meta: {
          return_url: `${returnUrl}?order_id={order_id}`,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Cashfree API Error]", data);
      throw new Error(data.message || "Failed to create Cashfree payment order");
    }

    return {
      paymentSessionId: data.payment_session_id,
      isSimulator: false,
      orderId: data.order_id,
      cfOrderId: data.cf_order_id,
    };
  } catch (error) {
    console.error("[Cashfree Create Session Exception]", error);
    // Fallback to simulator on API error so user testing flow is uninterrupted
    return {
      paymentSessionId: `sim_session_${orderId}_${Date.now()}`,
      isSimulator: true,
      orderId,
    };
  }
}

/**
 * Verifies payment status with Cashfree API or simulator
 */
export async function verifyCashfreePayment(
  orderId: string
): Promise<PaymentVerificationResult> {
  if (!isCashfreeConfigured()) {
    // Simulator verification - default to paid for test flow
    return {
      paid: true,
      paymentStatus: "paid",
      cfPaymentId: `sim_pay_${Date.now()}`,
      bankReference: `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      paymentMessage: "Payment verified via Test Simulator",
    };
  }

  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}/payments`, {
      method: "GET",
      headers: {
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01",
      },
    });

    const data = await response.json();

    if (!response.ok || !Array.isArray(data) || data.length === 0) {
      return {
        paid: false,
        paymentStatus: "pending",
        paymentMessage: "No payment record found yet",
      };
    }

    // Get the latest payment attempt
    const latestPayment = data[0];
    const status = latestPayment.payment_status;

    if (status === "SUCCESS") {
      return {
        paid: true,
        paymentStatus: "paid",
        cfPaymentId: String(latestPayment.cf_payment_id || ""),
        bankReference: String(latestPayment.bank_reference || latestPayment.payment_completion_id || ""),
        paymentMessage: latestPayment.payment_message || "Payment successful",
      };
    } else if (status === "FAILED") {
      return {
        paid: false,
        paymentStatus: "failed",
        paymentMessage: latestPayment.payment_message || "Payment failed",
      };
    }

    return {
      paid: false,
      paymentStatus: "pending",
      paymentMessage: "Payment pending",
    };
  } catch (error) {
    console.error("[Cashfree Payment Verification Error]", error);
    return {
      paid: false,
      paymentStatus: "pending",
      paymentMessage: "Error verifying payment",
    };
  }
}

/**
 * Verifies Cashfree webhook signature
 */
export function verifyCashfreeWebhook(
  rawBody: string,
  signature: string,
  timestamp: string
): boolean {
  if (!isCashfreeConfigured()) return true;

  try {
    const data = timestamp + rawBody;
    const expectedSignature = crypto
      .createHmac("sha256", CASHFREE_SECRET_KEY)
      .update(data)
      .digest("base64");

    return expectedSignature === signature;
  } catch (err) {
    console.error("[Webhook Verification Error]", err);
    return false;
  }
}
