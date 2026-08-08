import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { openNewBatch } from "@/lib/batch";
import { requireAdmin } from "@/lib/auth";

// GET /api/admin/batches - List all batches with summary metrics
export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const batches = await prisma.batch.findMany({
      include: {
        orders: {
          select: {
            id: true,
            totalAmount: true,
            paymentStatus: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const result = batches.map((batch) => {
      const totalOrders = batch.orders.length;
      const paidOrders = batch.orders.filter((o) => o.paymentStatus === "paid");
      const unpaidOrders = batch.orders.filter((o) => o.paymentStatus !== "paid");
      const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

      return {
        id: batch.id,
        name: batch.name,
        status: batch.status,
        createdAt: batch.createdAt,
        closedAt: batch.closedAt,
        totalOrders,
        paidCount: paidOrders.length,
        unpaidCount: unpaidOrders.length,
        totalRevenue,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[Admin Batches GET Error]", error);
    return NextResponse.json({ error: "Failed to fetch batches" }, { status: 500 });
  }
}

// POST /api/admin/batches - Create new batch
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json().catch(() => ({}));
    const { name } = body;

    const newBatch = await openNewBatch(name);

    return NextResponse.json(newBatch, { status: 201 });
  } catch (error) {
    console.error("[Admin Batches Create Error]", error);
    return NextResponse.json({ error: "Failed to create batch" }, { status: 500 });
  }
}
