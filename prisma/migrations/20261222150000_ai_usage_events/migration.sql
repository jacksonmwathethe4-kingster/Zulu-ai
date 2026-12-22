CREATE TABLE "AiUsageEvent" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "inputTokens" INTEGER,
  "outputTokens" INTEGER,
  "totalTokens" INTEGER,
  "latencyMs" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiUsageEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AiUsageEvent_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AiUsageEvent_ownerId_createdAt_idx" ON "AiUsageEvent"("ownerId", "createdAt");
CREATE INDEX "AiUsageEvent_providerId_createdAt_idx" ON "AiUsageEvent"("providerId", "createdAt");
