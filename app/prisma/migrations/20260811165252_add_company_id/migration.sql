-- AlterTable
ALTER TABLE "AdminSettings" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Batch" ADD COLUMN     "companyId" TEXT NOT NULL DEFAULT 'astera';

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "companyId" TEXT NOT NULL DEFAULT 'astera';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "companyId" TEXT NOT NULL DEFAULT 'astera';
