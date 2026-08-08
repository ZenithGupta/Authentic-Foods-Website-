import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { openNewBatch, closeCurrentBatch, getOrCreateCurrentBatch } from "@/lib/batch";
import { requireAdmin } from "@/lib/auth";

// GET settings
export async function GET() {
  let settings = await prisma.adminSettings.findUnique({
    where: { id: "singleton" },
  });

  if (!settings) {
    settings = await prisma.adminSettings.create({
      data: { id: "singleton", acceptingOrders: true },
    });
    // Ensure an initial batch exists when default is acceptingOrders=true
    await getOrCreateCurrentBatch();
  }

  return NextResponse.json(settings);
}

// PUT update settings
export async function PUT(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const { acceptingOrders } = body;

    const settings = await prisma.adminSettings.upsert({
      where: { id: "singleton" },
      update: { acceptingOrders },
      create: { id: "singleton", acceptingOrders },
    });

    if (acceptingOrders) {
      // Re-opening bookings creates a new Current Batch
      await openNewBatch();
    } else {
      // Closing bookings finalizes/closes the Current Batch
      await closeCurrentBatch();
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
