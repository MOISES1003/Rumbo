-- CreateEnum
CREATE TYPE "lesson_stage" AS ENUM ('notes', 'reading', 'exercises', 'review', 'final_quiz');

-- CreateEnum
CREATE TYPE "lesson_status" AS ENUM ('generating', 'ready', 'failed', 'cancelled');

-- CreateTable
CREATE TABLE "lessons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "topic_id" UUID NOT NULL,
    "stage" "lesson_stage" NOT NULL,
    "content" JSONB NOT NULL,
    "status" "lesson_status" NOT NULL DEFAULT 'generating',
    "prompt_version" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lessons_topic_stage_version_unique" ON "lessons"("topic_id", "stage", "version");

-- CreateIndex
CREATE INDEX "lessons_topic_stage_status_idx" ON "lessons"("topic_id", "stage", "status");

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
