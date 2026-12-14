-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN     "customRules" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "style" JSONB NOT NULL DEFAULT '{}',
ALTER COLUMN "goal" SET NOT NULL,
ALTER COLUMN "goal" SET DEFAULT '',
ALTER COLUMN "workContext" SET NOT NULL,
ALTER COLUMN "workContext" SET DEFAULT '',
ALTER COLUMN "level" SET NOT NULL,
ALTER COLUMN "level" SET DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "LearnerProfile_userId_key" ON "LearnerProfile"("userId");
