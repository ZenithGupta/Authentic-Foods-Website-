import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

// PUT /api/admin/batches/[id] - Update batch name or status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, status } = body;

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (status !== undefined) {
      dataToUpdate.status = status;
      if (status === "closed") {
        dataToUpdate.closedAt = new Date();
      }
    }

    const updatedBatch = await prisma.batch.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json(updatedBatch);
  } catch (error) {
    console.error("[Admin Batch Update Error]", error);
    return NextResponse.json({ error: "Failed to update batch" }, { status: 500 });
  }
}

// DELETE /api/admin/batches/[id] - Delete batch and associated orders
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;

    // Delete batch (cascade will delete related orders)
    await prisma.batch.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Admin Batch Delete Error]", error);
    return NextResponse.json({ error: "Failed to delete batch" }, { status: 500 });
  }
}
