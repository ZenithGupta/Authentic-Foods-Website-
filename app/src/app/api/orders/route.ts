import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerContact, items, totalAmount } = body;

    // Validate inputs
    if (!customerName || !customerContact || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Invalid order data. Name, contact, and items are required." },
        { status: 400 }
      );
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

    // Double-check the total amount and item prices against the database to prevent tampering
    // For MVP we just use the submitted amount, but in production, recalculate on the server.
    // We will do a basic sanity check here.
    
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
        customerName,
        customerContact,
        totalAmount: calculatedTotal,
        paymentStatus: "pending", // Phase 3 will handle actual payment updates
        orderSource: "customer",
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
