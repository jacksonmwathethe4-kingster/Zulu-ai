const { readdirSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const { PrismaClient } = require("@prisma/client");

async function main() {
  const migrationNames = readdirSync("prisma/migrations", { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();

  const prisma = new PrismaClient();
  let appliedNames = [];

  try {
    const rows = await prisma.$queryRaw`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
    appliedNames = [...new Set(rows.map(row => row.migration_name))];
  } catch (error) {
    const missingMigrationTable = error && (
      error.code === "P2021" ||
      String(error.message || "").includes("_prisma_migrations")
    );
    if (!missingMigrationTable) throw error;
    console.log("Migration history table is not present; a direct migration connection is required.");
  } finally {
    await prisma.$disconnect();
  }

  const applied = new Set(appliedNames);
  const pending = migrationNames.filter(name => !applied.has(name));

  if (pending.length === 0) {
    console.log(`Database already has all ${migrationNames.length} application migrations; skipping the migration runner.`);
    return;
  }

  if (!process.env.DIRECT_URL) {
    throw new Error(
      `Found ${pending.length} pending database migration(s). Set DIRECT_URL in Render to the Neon direct (non-pooled) connection string before deploying schema changes. Runtime traffic continues to use DATABASE_URL.`
    );
  }

  console.log(`Applying ${pending.length} pending migration(s) using the direct database connection.`);
  const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: process.env.DIRECT_URL },
    stdio: "inherit"
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

main().catch(error => {
  console.error("Safe migration check failed:", error.message || error);
  process.exitCode = 1;
});
