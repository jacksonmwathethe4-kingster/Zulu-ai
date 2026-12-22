CREATE TABLE "AiBudgetReservation" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "amountUsd" DECIMAL(14,8) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'reserved',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "settledAt" TIMESTAMP(3),
  CONSTRAINT "AiBudgetReservation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AiBudgetReservation_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AiBudgetReservation_createdAt_idx" ON "AiBudgetReservation"("createdAt");
CREATE INDEX "AiBudgetReservation_ownerId_createdAt_idx" ON "AiBudgetReservation"("ownerId", "createdAt");
