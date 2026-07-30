import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyCashfreeWebhook } from "@/lib/payments/cashfree";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get("x-webhook-signature") ||
      request.headers.get("x-signature") ||
      "";
    const timestamp =
      request.headers.get("x-webhook-timestamp") ||
      request.headers.get("x-timestamp") ||
      "";

    const isValid = verifyCashfreeWebhook(rawBody, signature, timestamp);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    let payload: any = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const eventType = payload.type || payload.event || "";
    const data = payload.data || payload;

    const orderId =
      data.order?.order_id ||
      data.order_id ||
      payload.orderId;

    const payment = data.payment || {};
    const paymentStatus = payment.payment_status || data.payment_status || "";
    const cfPaymentId = String(payment.cf_payment_id || data.cf_payment_id || "");
    const bankReference = String(
      payment.bank_reference || payment.payment_completion_id || data.bank_reference || ""
    );

    if (orderId) {
      if (
        eventType === "PAYMENT_SUCCESS_WEBHOOK" ||
        eventType === "PAYMENT_SUCCESS" ||
        paymentStatus === "SUCCESS"
      ) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: "paid",
            cfPaymentId,
            bankReference,
          },
        });
        console.log(`[Cashfree Webhook] Order ${orderId} marked as PAID.`);
      } else if (
        eventType === "PAYMENT_FAILED_WEBHOOK" ||
        eventType === "PAYMENT_FAILED" ||
        paymentStatus === "FAILED"
      ) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: "failed",
          },
        });
        console.log(`[Cashfree Webhook] Order ${orderId} marked as FAILED.`);
      }
    }

    return NextResponse.json({ status: "OK" });
  } catch (error) {
    console.error("[Cashfree Webhook Error]", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
