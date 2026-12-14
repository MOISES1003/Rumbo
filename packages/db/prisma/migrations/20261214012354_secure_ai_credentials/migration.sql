-- AlterTable
ALTER TABLE "AiCredentials" ADD COLUMN     "authTag" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "encryptedKey" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "iv" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "keyVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "lastCheckedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "AiCredentials_userId_idx" ON "AiCredentials"("userId");
