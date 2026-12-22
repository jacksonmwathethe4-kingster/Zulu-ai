CREATE TABLE "GitHubConnection" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "githubUserId" TEXT NOT NULL,
  "login" TEXT NOT NULL,
  "accessTokenEncrypted" TEXT NOT NULL,
  "scopes" TEXT NOT NULL,
  "selectedRepoFullName" TEXT,
  "selectedRepoDefaultBranch" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GitHubConnection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GitHubConnection_ownerId_key" ON "GitHubConnection"("ownerId");
ALTER TABLE "GitHubConnection" ADD CONSTRAINT "GitHubConnection_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
