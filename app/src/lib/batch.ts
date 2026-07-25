import prisma from "@/lib/prisma";

export async function getOrCreateCurrentBatch() {
  // Find an active open batch
  let currentBatch = await prisma.batch.findFirst({
    where: { status: "open" },
    orderBy: { createdAt: "desc" },
  });

  if (!currentBatch) {
    // Determine batch number
    const count = await prisma.batch.count();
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
      },
    });
  }

  return currentBatch;
}

export async function closeCurrentBatch() {
  const openBatches = await prisma.batch.findMany({
    where: { status: "open" },
  });

  if (openBatches.length > 0) {
    await prisma.batch.updateMany({
      where: { status: "open" },
      data: {
        status: "closed",
        closedAt: new Date(),
      },
    });
  }
}

export async function openNewBatch(customName?: string) {
  // Close any active open batches first
  await closeCurrentBatch();

  const count = await prisma.batch.count();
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
    },
  });
}
