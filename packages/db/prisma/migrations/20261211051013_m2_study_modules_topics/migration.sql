-- CreateEnum
CREATE TYPE "topic_creation_mode" AS ENUM ('full', 'quick', 'imported');

-- CreateEnum
CREATE TYPE "topic_status" AS ENUM ('pending', 'active', 'completed');

-- CreateEnum
CREATE TYPE "syllabus_import_status" AS ENUM ('draft', 'confirmed');

-- CreateTable
CREATE TABLE "study_modules" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "objective" TEXT NOT NULL DEFAULT '',
    "icon" TEXT NOT NULL DEFAULT 'book',
    "color" TEXT NOT NULL DEFAULT 'primary',
    "archived_at" TIMESTAMPTZ(6),
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "study_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "module_id" UUID NOT NULL,
    "parent_id" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "mode" "topic_creation_mode" NOT NULL,
    "status" "topic_status" NOT NULL DEFAULT 'pending',
    "instructions" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_imports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "module_id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "extracted_text" TEXT NOT NULL,
    "structure" JSONB NOT NULL,
    "status" "syllabus_import_status" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_imports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "study_modules_user_archived_position_idx" ON "study_modules"("user_id", "archived_at", "position");

-- CreateIndex
CREATE UNIQUE INDEX "study_modules_id_user_id_unique" ON "study_modules"("id", "user_id");

-- CreateIndex
CREATE INDEX "topics_module_parent_position_idx" ON "topics"("module_id", "parent_id", "position");

-- CreateIndex
CREATE INDEX "topics_module_status_idx" ON "topics"("module_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "topics_id_module_id_unique" ON "topics"("id", "module_id");

-- CreateIndex
CREATE INDEX "syllabus_imports_module_status_idx" ON "syllabus_imports"("module_id", "status");

-- AddForeignKey
ALTER TABLE "study_modules" ADD CONSTRAINT "study_modules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topics" ADD CONSTRAINT "topics_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "study_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topics" ADD CONSTRAINT "topics_parent_id_module_id_fkey" FOREIGN KEY ("parent_id", "module_id") REFERENCES "topics"("id", "module_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_imports" ADD CONSTRAINT "syllabus_imports_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "study_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
