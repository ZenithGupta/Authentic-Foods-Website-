import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyCashfreeWebhook } from "@/lib/payments/cashfree";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature") || "";
    const timestamp = request.headers.get("x-webhook-timestamp") || "";

    const isValid = verifyCashfreeWebhook(rawBody, signature, timestamp);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    const payload = JSON.parse(rawBody);

    // Cashfree event type checking
    if (payload.type === "PAYMENT_SUCCESS_WEBHOOK" || payload.event === "PAYMENT_SUCCESS") {
      const data = payload.data || payload;
      const orderId = data.order?.order_id || data.order_id;
      const payment = data.payment || {};
      const cfPaymentId = String(payment.cf_payment_id || "");
      const bankReference = String(payment.bank_reference || "");

      if (orderId) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: "paid",
            cfPaymentId,
            bankReference,
          },
        });
        console.log(`[Webhook] Order ${orderId} marked as paid.`);
      }
    }

    return NextResponse.json({ status: "OK" });
  } catch (error) {
    console.error("[Webhook Error]", error);
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }
}
