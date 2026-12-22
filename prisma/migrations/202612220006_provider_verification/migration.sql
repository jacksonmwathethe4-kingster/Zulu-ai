CREATE TABLE "ProviderVerification" (
  "id" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'unverified',
  "model" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "lastCheckedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "latencyMs" INTEGER,
  "lastError" TEXT,
  CONSTRAINT "ProviderVerification_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProviderVerification_providerId_key" ON "ProviderVerification"("providerId");
