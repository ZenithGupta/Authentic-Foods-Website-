import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCompanyOrDefault } from "@/lib/company";
import { requireAdmin } from "@/lib/auth";

// GET all menu items (public - shows only available; admin with ?all=true shows all)
export async function GET(request: NextRequest) {
  const showAll = request.nextUrl.searchParams.get("all") === "true";
  const companyId = getCompanyOrDefault(request.nextUrl.searchParams.get("company"));

  if (showAll) {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
  }

  const items = await prisma.menuItem.findMany({
    where: showAll ? { companyId } : { isAvailable: true, companyId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(items);
}

// POST create a new menu item
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const { name, description, price, imageUrl, isAvailable, companyId: bodyCompanyId } = body;
    const companyId = getCompanyOrDefault(bodyCompanyId);

    if (!name || !description || price === undefined) {
      return NextResponse.json(
        { error: "Name, description, and price are required" },
        { status: 400 }
      );
    }

    const item = await prisma.menuItem.create({
      data: {
        companyId,
        name,
        description,
        price: parseFloat(price),
        imageUrl: imageUrl || "",
        isAvailable: isAvailable !== false,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Error creating menu item:", error);
    return NextResponse.json(
      { error: "Failed to create menu item" },
      { status: 500 }
    );
  }
}
