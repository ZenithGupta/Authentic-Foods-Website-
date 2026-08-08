import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

// DELETE /api/admin/orders/bulk - Delete selected orders
export async function DELETE(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const { orderIds } = body;

    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json({ error: "orderIds array is required" }, { status: 400 });
    }

    const result = await prisma.order.deleteMany({
      where: {
        id: {
          in: orderIds,
        },
      },
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error("[Admin Orders Bulk Delete Error]", error);
    return NextResponse.json({ error: "Failed to delete orders" }, { status: 500 });
  }
}
