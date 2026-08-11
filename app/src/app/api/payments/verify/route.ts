import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyCashfreePayment } from "@/lib/payments/cashfree";

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("order_id");

  if (!orderId) {
    return NextResponse.json({ error: "order_id parameter is required" }, { status: 400 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // If order is already marked paid, return it directly
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ success: true, order });
    }

    // Verify payment status with Cashfree / Simulator
    const result = await verifyCashfreePayment(orderId);

    if (result.paid) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "paid",
          cfPaymentId: result.cfPaymentId,
          bankReference: result.bankReference,
        },
        include: { items: true },
      });

      return NextResponse.json({ success: true, order: updatedOrder, verification: result });
    } else {
      return NextResponse.json({
        success: false,
        paymentStatus: result.paymentStatus,
        message: result.paymentMessage || "Payment pending or failed",
        order,
      });
    }
  } catch (error: any) {
    console.error("[Payment Verify API Error]", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify payment" },
      { status: 500 }
    );
  }
}

// POST endpoint to allow manual/simulated payment completion in test mode
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, simulateSuccess } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (simulateSuccess) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "paid",
          cfPaymentId: `sim_pay_${Date.now()}`,
          bankReference: `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`,
        },
        include: { items: true },
      });
      return NextResponse.json({ success: true, order: updatedOrder });
    } else {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "failed" },
        include: { items: true },
      });
      return NextResponse.json({ success: false, order: updatedOrder });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
