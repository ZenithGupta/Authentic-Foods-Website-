import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

// PUT /api/admin/orders/[id] - Edit existing order or update fulfillment/payment status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    const body = await request.json();
    const {
      customerName,
      customerContact,
      paymentStatus,
      cfPaymentId,
      bankReference,
      isFulfilled,
      items,
      totalAmount,
    } = body;

    // Check if order exists
    const existingOrder = await prisma.order.findUnique({ where: { id } });
    if (!existingOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (customerName !== undefined) updateData.customerName = customerName;
    if (customerContact !== undefined) updateData.customerContact = customerContact;
    if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
    if (cfPaymentId !== undefined) updateData.cfPaymentId = cfPaymentId;
    if (bankReference !== undefined) updateData.bankReference = bankReference;
    if (isFulfilled !== undefined) updateData.isFulfilled = isFulfilled;
    if (totalAmount !== undefined) updateData.totalAmount = parseFloat(totalAmount);

    // Mark that this order was modified
    if (existingOrder.orderSource === "customer") {
      updateData.orderSource = "customer (admin-edited)";
    }

    // If items are provided, replace existing order items
    if (items && Array.isArray(items)) {
      await prisma.orderItem.deleteMany({ where: { orderId: id } });

      updateData.items = {
        create: items.map((item: any) => ({
          menuItemId: item.menuItemId || null,
          itemName: item.itemName,
          itemPrice: parseFloat(item.itemPrice),
          quantity: parseInt(item.quantity, 10),
        })),
      };
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: updateData,
      include: { items: true },
    });

    return NextResponse.json(updatedOrder);
  } catch (error) {
    console.error("[Admin Order PUT Error]", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

// DELETE /api/admin/orders/[id] - Delete / Cancel an order
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Admin Order DELETE Error]", error);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
