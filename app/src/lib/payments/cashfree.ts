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
  /** Environment the session was created in — must match the drop-in SDK mode */
  mode: "sandbox" | "production";
}

export interface PaymentVerificationResult {
  paid: boolean;
  paymentStatus: "paid" | "pending" | "failed";
  cfPaymentId?: string;
  bankReference?: string;
  paymentMessage?: string;
}

export function getCashfreeConfig() {
  const appId = (process.env.CASHFREE_APP_ID || "").trim().replace(/^["']|["']$/g, "");
  const secretKey = (process.env.CASHFREE_SECRET_KEY || "").trim().replace(/^["']|["']$/g, "");
  const env = (process.env.CASHFREE_ENV || "SANDBOX").trim().toUpperCase();

  const apiBase =
    env === "PRODUCTION"
      ? "https://api.cashfree.com/pg"
      : "https://sandbox.cashfree.com/pg";

  return { appId, secretKey, env, apiBase };
}

/** Drop-in SDK mode matching the configured Cashfree environment */
export function getCashfreeSdkMode(): "sandbox" | "production" {
  return getCashfreeConfig().env === "PRODUCTION" ? "production" : "sandbox";
}

// Helper to check if credentials are provided
export function isCashfreeConfigured(): boolean {
  const { appId, secretKey } = getCashfreeConfig();
  return (
    Boolean(appId) &&
    Boolean(secretKey) &&
    appId !== "TEST_APP_ID" &&
    secretKey !== "TEST_SECRET_KEY"
  );
}

/**
 * Creates a Cashfree payment session or fallback simulator session
 */
export async function createCashfreePaymentOrder(
  params: CreatePaymentOrderParams
): Promise<PaymentSessionResult> {
  const { orderId, amount, customerName, customerPhone, returnUrl } = params;

  const mode = getCashfreeSdkMode();

  // Use simulator if real credentials are not provided
  if (!isCashfreeConfigured()) {
    console.log(`[Payment] Cashfree credentials not configured. Using Test Simulator for order ${orderId}`);
    return {
      paymentSessionId: `sim_session_${orderId}_${Date.now()}`,
      isSimulator: true,
      orderId,
      mode,
    };
  }

  const { appId, secretKey, apiBase } = getCashfreeConfig();

  try {
    const response = await fetch(`${apiBase}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": appId,
        "x-client-secret": secretKey,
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
      // If the order already exists on Cashfree, retrieve the existing payment session
      if (data.code === "order_already_exists" || data.message?.includes("already present")) {
        console.log(`[Cashfree] Order ${orderId} already exists. Fetching existing session...`);
        const existingRes = await fetch(`${apiBase}/orders/${orderId}`, {
          method: "GET",
          headers: {
            "x-client-id": appId,
            "x-client-secret": secretKey,
            "x-api-version": "2023-08-01",
          },
        });

        const existingData = await existingRes.json();
        if (existingRes.ok && existingData.payment_session_id) {
          return {
            paymentSessionId: existingData.payment_session_id,
            isSimulator: false,
            orderId: existingData.order_id,
            cfOrderId: existingData.cf_order_id,
            mode,
          };
        }
      }

      console.error("[Cashfree API Error]", data);
      throw new Error(data.message || "Failed to create Cashfree payment order");
    }

    return {
      paymentSessionId: data.payment_session_id,
      isSimulator: false,
      orderId: data.order_id,
      cfOrderId: data.cf_order_id,
      mode,
    };
  } catch (error: any) {
    console.error("[Cashfree Create Session Exception]", error);
    throw error;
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

  const { appId, secretKey, apiBase } = getCashfreeConfig();

  try {
    const response = await fetch(`${apiBase}/orders/${orderId}/payments`, {
      method: "GET",
      headers: {
        "x-client-id": appId,
        "x-client-secret": secretKey,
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

  const { secretKey } = getCashfreeConfig();

  try {
    const data = timestamp + rawBody;
    const expectedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(data)
      .digest("base64");

    return expectedSignature === signature;
  } catch (err) {
    console.error("[Webhook Verification Error]", err);
    return false;
  }
}
