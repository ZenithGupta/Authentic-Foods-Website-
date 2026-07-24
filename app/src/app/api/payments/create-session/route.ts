import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createCashfreePaymentOrder } from "@/lib/payments/cashfree";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Check if bookings are currently open
    const settings = await prisma.adminSettings.findUnique({
      where: { id: "singleton" },
    });

    if (settings && !settings.acceptingOrders) {
      return NextResponse.json(
        { error: "Bookings are currently closed by admin" },
        { status: 400 }
      );
    }

    const origin = request.headers.get("origin") || request.nextUrl.origin;
    const returnUrl = `${origin}/order-status`;

    const paymentSession = await createCashfreePaymentOrder({
      orderId: order.id,
      amount: order.totalAmount,
      customerName: order.customerName,
      customerPhone: order.customerContact,
      returnUrl,
    });

    return NextResponse.json({
      success: true,
      ...paymentSession,
    });
  } catch (error: any) {
    console.error("[Payment Session Error]", error);
    return NextResponse.json(
      { error: error.message || "Failed to create payment session" },
      { status: 500 }
    );
  }
}
