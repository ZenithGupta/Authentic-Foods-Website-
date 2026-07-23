import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET settings
export async function GET() {
  let settings = await prisma.adminSettings.findUnique({
    where: { id: "singleton" },
  });

  if (!settings) {
    settings = await prisma.adminSettings.create({
      data: { id: "singleton", acceptingOrders: true },
    });
  }

  return NextResponse.json(settings);
}

// PUT update settings
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { acceptingOrders } = body;

    const settings = await prisma.adminSettings.upsert({
      where: { id: "singleton" },
      update: { acceptingOrders },
      create: { id: "singleton", acceptingOrders },
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
