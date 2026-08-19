import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getCompanyOrDefault } from "@/lib/company";

interface ReportEntry {
  customerName: string;
  customerContact: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  orderDate: string;
  paymentStatus: string;
}

interface ItemGroup {
  itemName: string;
  orderCount: number; // distinct orders containing this item
  totalQuantity: number;
  totalValue: number;
  entries: ReportEntry[];
}

// GET /api/admin/reports/items?company=astera&batchId=current|all|<id>
// Builds an item-wise order report: for every menu item, which customers
// ordered it (with quantities and line totals), plus a per-item summary.
// The batchId param mirrors the admin orders route semantics:
//   current -> the open batch (falls back to the latest batch)
//   all     -> no batch filter (every order for the company)
//   <id>    -> a specific batch
export async function GET(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const companyId = getCompanyOrDefault(
      request.nextUrl.searchParams.get("company")
    );
    const batchIdParam = request.nextUrl.searchParams.get("batchId");

    const whereClause: Prisma.OrderWhereInput = {
      companyId,
      // The report only covers confirmed (paid) orders.
      paymentStatus: "paid",
    };

    // Resolve the batch filter (same semantics as /api/admin/orders)
    let resolvedBatch: { id: string; name: string; status: string } | null =
      null;
    if (batchIdParam && batchIdParam !== "all") {
      if (batchIdParam === "current") {
        resolvedBatch = await prisma.batch.findFirst({
          where: { status: "open", companyId },
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, status: true },
        });
        if (!resolvedBatch) {
          resolvedBatch = await prisma.batch.findFirst({
            where: { companyId },
            orderBy: { createdAt: "desc" },
            select: { id: true, name: true, status: true },
          });
        }
      } else {
        resolvedBatch = await prisma.batch.findUnique({
          where: { id: batchIdParam },
          select: { id: true, name: true, status: true },
        });
        if (!resolvedBatch) {
          return NextResponse.json(
            { error: "Batch not found" },
            { status: 404 }
          );
        }
      }
      if (resolvedBatch) {
        whereClause.batchId = resolvedBatch.id;
      }
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: { items: true },
      orderBy: { createdAt: "asc" },
    });

    // Group order items by item name (grouping by name is reliable even for
    // legacy orders that have no menuItemId link).
    const groups = new Map<string, ItemGroup>();

    for (const order of orders) {
      const seenOrderIds = new Set<string>();
      for (const item of order.items) {
        const group =
          groups.get(item.itemName) ??
          ({
            itemName: item.itemName,
            orderCount: 0,
            totalQuantity: 0,
            totalValue: 0,
            entries: [],
          } satisfies ItemGroup);

        group.entries.push({
          customerName: order.customerName,
          customerContact: order.customerContact,
          quantity: item.quantity,
          unitPrice: item.itemPrice,
          lineTotal: item.itemPrice * item.quantity,
          orderDate: order.orderDate.toISOString(),
          paymentStatus: order.paymentStatus,
        });
        group.totalQuantity += item.quantity;
        group.totalValue += item.itemPrice * item.quantity;

        if (!seenOrderIds.has(order.id)) {
          seenOrderIds.add(order.id);
          group.orderCount += 1;
        }
        groups.set(item.itemName, group);
      }
    }

    const itemGroups = Array.from(groups.values()).sort(
      (a, b) => b.totalValue - a.totalValue
    );

    const summary = itemGroups.map((g) => ({
      itemName: g.itemName,
      orderCount: g.orderCount,
      totalQuantity: g.totalQuantity,
      totalValue: g.totalValue,
    }));

    const grandTotals = {
      itemCount: itemGroups.length,
      totalOrderLines: itemGroups.reduce((sum, g) => sum + g.entries.length, 0),
      totalQuantity: itemGroups.reduce((sum, g) => sum + g.totalQuantity, 0),
      totalValue: itemGroups.reduce((sum, g) => sum + g.totalValue, 0),
    };

    return NextResponse.json({
      companyId,
      batchId: batchIdParam || null,
      batch: resolvedBatch,
      generatedAt: new Date().toISOString(),
      orderCount: orders.length,
      itemGroups,
      summary,
      grandTotals,
    });
  } catch (error) {
    console.error("[Admin Reports Items Error]", error);
    return NextResponse.json(
      { error: "Failed to build item report" },
      { status: 500 }
    );
  }
}
