-- AlterTable
ALTER TABLE "Topic" ADD COLUMN     "level" TEXT,
ADD COLUMN     "mode" TEXT NOT NULL DEFAULT 'full',
ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "TopicDraft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "level" TEXT,
    "sourceText" TEXT,
    "sourceName" TEXT,
    "sourceMime" TEXT,
    "proposal" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TopicDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TopicDraft_userId_moduleId_idx" ON "TopicDraft"("userId", "moduleId");

-- CreateIndex
CREATE INDEX "TopicDraft_status_idx" ON "TopicDraft"("status");

-- CreateIndex
CREATE INDEX "Topic_parentId_idx" ON "Topic"("parentId");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicDraft" ADD CONSTRAINT "TopicDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicDraft" ADD CONSTRAINT "TopicDraft_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "StudyModule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
