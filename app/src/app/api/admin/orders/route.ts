import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateCurrentBatch } from "@/lib/batch";
import { requireAdmin } from "@/lib/auth";
import { getCompanyOrDefault } from "@/lib/company";

// GET /api/admin/orders?company=...&batchId=...&search=...&paymentStatus=...
export async function GET(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const searchParams = request.nextUrl.searchParams;
    const companyId = getCompanyOrDefault(searchParams.get("company"));
    const batchIdParam = searchParams.get("batchId");
    const searchParam = searchParams.get("search") || "";
    const paymentStatusParam = searchParams.get("paymentStatus");

    let whereClause: any = { companyId };

    // 1. Batch Filter
    if (batchIdParam && batchIdParam !== "all") {
      if (batchIdParam === "current") {
        const currentBatch = await prisma.batch.findFirst({
          where: { status: "open", companyId },
          orderBy: { createdAt: "desc" },
        });
        if (currentBatch) {
          whereClause.batchId = currentBatch.id;
        } else {
          // If no open batch, fetch orders with null batch or latest closed batch
          const latestBatch = await prisma.batch.findFirst({
            where: { companyId },
            orderBy: { createdAt: "desc" },
          });
          if (latestBatch) {
            whereClause.batchId = latestBatch.id;
          }
        }
      } else {
        whereClause.batchId = batchIdParam;
      }
    }

    // 2. Search Filter (Name or Contact)
    if (searchParam.trim()) {
      const query = searchParam.trim();
      whereClause.OR = [
        { customerName: { contains: query } },
        { customerContact: { contains: query } },
      ];
    }

    // 3. Payment Status Filter
    if (paymentStatusParam) {
      if (paymentStatusParam === "unpaid") {
        whereClause.paymentStatus = { not: "paid" };
      } else if (paymentStatusParam !== "all") {
        whereClause.paymentStatus = paymentStatusParam;
      }
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        items: true,
        batch: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("[Admin Orders GET Error]", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

// POST /api/admin/orders - Manual order creation by admin
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const {
      customerName,
      customerContact,
      items, // array of { itemName, itemPrice, quantity, menuItemId }
      totalAmount,
      paymentStatus = "paid",
      cfPaymentId = "",
      bankReference = "",
      isFulfilled = false,
      batchId,
      companyId: bodyCompanyId,
    } = body;

    const companyId = getCompanyOrDefault(bodyCompanyId);

    if (!customerName || !customerContact || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Name, contact, and items are required." }, { status: 400 });
    }

    // Determine batch
    let targetBatchId = batchId;
    if (!targetBatchId) {
      const currentBatch = await getOrCreateCurrentBatch(companyId);
      targetBatchId = currentBatch.id;
    }

    let calculatedTotal = 0;
    const orderItemsData = items.map((item: any) => {
      const price = parseFloat(item.itemPrice);
      const qty = parseInt(item.quantity, 10);
      calculatedTotal += price * qty;

      return {
        menuItemId: item.menuItemId || null,
        itemName: item.itemName,
        itemPrice: price,
        quantity: qty,
      };
    });

    const order = await prisma.order.create({
      data: {
        companyId,
        customerName,
        customerContact,
        totalAmount: totalAmount ? parseFloat(totalAmount) : calculatedTotal,
        paymentStatus,
        cfPaymentId,
        bankReference,
        isFulfilled,
        orderSource: "admin",
        batchId: targetBatchId,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
        batch: true,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("[Admin Order Create Error]", error);
    return NextResponse.json({ error: "Failed to create manual order" }, { status: 500 });
  }
}
