-- AlterTable
ALTER TABLE "Users" ADD COLUMN     "explorationOnly" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false;
