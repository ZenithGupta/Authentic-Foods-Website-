import prisma from "@/lib/prisma";
import { CompanyId } from "@/lib/company";

export async function getOrCreateCurrentBatch(companyId: CompanyId) {
  // Find an active open batch for this company
  let currentBatch = await prisma.batch.findFirst({
    where: { status: "open", companyId },
    orderBy: { createdAt: "desc" },
  });

  if (!currentBatch) {
    // Determine batch number (per company)
    const count = await prisma.batch.count({ where: { companyId } });
    const batchNumber = count + 1;
    const dateStr = new Date().toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    
    currentBatch = await prisma.batch.create({
      data: {
        name: `Batch #${batchNumber} - ${dateStr}`,
        status: "open",
        companyId,
      },
    });
  }

  return currentBatch;
}

export async function closeCurrentBatch(companyId: CompanyId) {
  const openBatches = await prisma.batch.findMany({
    where: { status: "open", companyId },
  });

  if (openBatches.length > 0) {
    await prisma.batch.updateMany({
      where: { status: "open", companyId },
      data: {
        status: "closed",
        closedAt: new Date(),
      },
    });
  }
}

export async function openNewBatch(companyId: CompanyId, customName?: string) {
  // Close any active open batches first for this company
  await closeCurrentBatch(companyId);

  const count = await prisma.batch.count({ where: { companyId } });
  const batchNumber = count + 1;
  const dateStr = new Date().toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const name = customName || `Batch #${batchNumber} - ${dateStr}`;

  return await prisma.batch.create({
    data: {
      name,
      status: "open",
      companyId,
    },
  });
}
