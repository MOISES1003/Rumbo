-- CreateTable
CREATE TABLE "LessonStage" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'idle',
    "currentVersion" INTEGER NOT NULL DEFAULT 0,
    "generationCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonVersion" (
    "id" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "model" TEXT,
    "promptVersion" TEXT NOT NULL DEFAULT 'v1',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LessonStage_status_idx" ON "LessonStage"("status");

-- CreateIndex
CREATE UNIQUE INDEX "LessonStage_topicId_stage_key" ON "LessonStage"("topicId", "stage");

-- CreateIndex
CREATE INDEX "LessonVersion_stageId_idx" ON "LessonVersion"("stageId");

-- CreateIndex
CREATE UNIQUE INDEX "LessonVersion_stageId_version_key" ON "LessonVersion"("stageId", "version");

-- AddForeignKey
ALTER TABLE "LessonStage" ADD CONSTRAINT "LessonStage_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonVersion" ADD CONSTRAINT "LessonVersion_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "LessonStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
