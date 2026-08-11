import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateCurrentBatch } from "@/lib/batch";
import { getCompanyOrDefault } from "@/lib/company";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerContact, items, totalAmount, companyId: bodyCompanyId } = body;
    const companyId = getCompanyOrDefault(bodyCompanyId);

    // Validate inputs
    if (!customerName || !customerContact || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Invalid order data. Name, contact, and items are required." },
        { status: 400 }
      );
    }

    // Check if bookings are currently open for this company
    const settings = await prisma.adminSettings.findUnique({
      where: { id: companyId },
    });

    if (settings && !settings.acceptingOrders) {
      return NextResponse.json(
        { error: "Bookings are currently closed by admin" },
        { status: 400 }
      );
    }

    // Get active open batch for this company
    const currentBatch = await getOrCreateCurrentBatch(companyId);

    let calculatedTotal = 0;
    const orderItemsData = [];

    for (const item of items) {
      const dbItem = await prisma.menuItem.findUnique({
        where: { id: item.menuItemId }
      });

      if (!dbItem || !dbItem.isAvailable) {
        return NextResponse.json(
          { error: `Item ${item.itemName} is currently unavailable or doesn't exist.` },
          { status: 400 }
        );
      }

      calculatedTotal += dbItem.price * item.quantity;

      orderItemsData.push({
        menuItemId: dbItem.id,
        itemName: dbItem.name,
        itemPrice: dbItem.price,
        quantity: item.quantity
      });
    }

    // Proceed to create the order in the database
    const order = await prisma.order.create({
      data: {
        companyId,
        customerName,
        customerContact,
        totalAmount: calculatedTotal,
        paymentStatus: "pending",
        orderSource: "customer",
        batchId: currentBatch.id,
        items: {
          create: orderItemsData
        }
      },
      include: {
        items: true
      }
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: "Failed to create order. Please try again." },
      { status: 500 }
    );
  }
}
