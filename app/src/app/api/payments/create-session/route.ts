import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createCashfreePaymentOrder } from "@/lib/payments/cashfree";
import { COMPANIES, isValidCompany } from "@/lib/company";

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

    // Determine return URL based on order's company
    const companyId = order.companyId;
    const basePath = isValidCompany(companyId) ? COMPANIES[companyId].basePath : "/astera-delivery";
    const origin = request.headers.get("origin") || request.nextUrl.origin;
    const returnUrl = `${origin}${basePath}/order-status`;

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
