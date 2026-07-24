import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET /api/admin/orders?date=today|all|YYYY-MM-DD
export async function GET(request: NextRequest) {
  try {
    const dateParam = request.nextUrl.searchParams.get("date") || "all";

    let dateFilter: any = {};

    if (dateParam === "today") {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      dateFilter = {
        orderDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      };
    } else if (dateParam !== "all") {
      const targetDate = new Date(dateParam);
      if (!isNaN(targetDate.getTime())) {
        const start = new Date(targetDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(targetDate);
        end.setHours(23, 59, 59, 999);

        dateFilter = {
          orderDate: {
            gte: start,
            lte: end,
          },
        };
      }
    }

    const orders = await prisma.order.findMany({
      where: dateFilter,
      include: {
        items: true,
      },
      orderBy: {
        orderDate: "desc",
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
  try {
    const body = await request.json();
    const {
      customerName,
      customerContact,
      items, // array of { itemName, itemPrice, quantity }
      totalAmount,
      paymentStatus = "paid",
      cfPaymentId = "",
      bankReference = "",
      isFulfilled = false,
    } = body;

    if (!customerName || !customerContact || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Name, contact, and items are required." }, { status: 400 });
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
        customerName,
        customerContact,
        totalAmount: totalAmount ? parseFloat(totalAmount) : calculatedTotal,
        paymentStatus,
        cfPaymentId,
        bankReference,
        isFulfilled,
        orderSource: "admin", // Tracked as admin-created
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("[Admin Order Create Error]", error);
    return NextResponse.json({ error: "Failed to create manual order" }, { status: 500 });
  }
}
