-- DropForeignKey
ALTER TABLE "Topic" DROP CONSTRAINT "Topic_moduleId_fkey";

-- AlterTable
ALTER TABLE "StudyModule" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "color" TEXT NOT NULL DEFAULT 'violet',
ADD COLUMN     "icon" TEXT NOT NULL DEFAULT 'book-open',
ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "StudyModule_userId_archivedAt_idx" ON "StudyModule"("userId", "archivedAt");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "StudyModule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
