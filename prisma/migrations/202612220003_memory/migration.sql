ALTER TABLE "User" ADD COLUMN "memoryEnabled" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "MemoryItem" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MemoryItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "MemoryItem_ownerId_updatedAt_idx" ON "MemoryItem"("ownerId", "updatedAt");
ALTER TABLE "MemoryItem" ADD CONSTRAINT "MemoryItem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
