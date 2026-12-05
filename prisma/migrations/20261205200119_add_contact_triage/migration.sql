-- CreateEnum
CREATE TYPE "ContactCategory" AS ENUM ('proposal', 'question', 'compliment', 'spam');

-- AlterTable
ALTER TABLE "contact_messages" ADD COLUMN     "aiSummary" TEXT,
ADD COLUMN     "category" "ContactCategory";
