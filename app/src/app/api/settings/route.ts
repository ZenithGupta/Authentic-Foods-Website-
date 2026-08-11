import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { openNewBatch, closeCurrentBatch, getOrCreateCurrentBatch } from "@/lib/batch";
import { getCompanyOrDefault } from "@/lib/company";
import { requireAdmin } from "@/lib/auth";

// GET settings for a company
export async function GET(request: NextRequest) {
  const companyId = getCompanyOrDefault(request.nextUrl.searchParams.get("company"));

  let settings = await prisma.adminSettings.findUnique({
    where: { id: companyId },
  });

  if (!settings) {
    settings = await prisma.adminSettings.create({
      data: { id: companyId, acceptingOrders: true },
    });
    // Ensure an initial batch exists when default is acceptingOrders=true
    await getOrCreateCurrentBatch(companyId);
  }

  return NextResponse.json(settings);
}

// PUT update settings for a company
export async function PUT(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const { acceptingOrders, companyId: bodyCompanyId } = body;
    const companyId = getCompanyOrDefault(bodyCompanyId);

    const settings = await prisma.adminSettings.upsert({
      where: { id: companyId },
      update: { acceptingOrders },
      create: { id: companyId, acceptingOrders },
    });

    if (acceptingOrders) {
      // Re-opening bookings creates a new Current Batch
      await openNewBatch(companyId);
    } else {
      // Closing bookings finalizes/closes the Current Batch
      await closeCurrentBatch(companyId);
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
