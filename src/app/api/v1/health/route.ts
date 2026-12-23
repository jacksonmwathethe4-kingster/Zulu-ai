import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const requiredTables = [
  "Conversation",
  "Message",
  "MemoryItem",
  "GitHubConnection",
  "PersonalAccessToken",
  "RateLimitBucket",
  "ProviderVerification",
  "AiUsageEvent",
  "MessageAttachment",
  "AiBudgetReservation"
] as const;

export async function GET() {
  const result: {
    status: string;
    app: string;
    database: string;
    schema: { complete: boolean; migrationCount: number | null; missingTables: string[] } | null;
    timestamp: string;
  } = {
    status: "ok",
    app: "ok",
    database: "not_configured",
    schema: null,
    timestamp: new Date().toISOString()
  };

  if (process.env.DATABASE_URL) {
    try {
      await db.$queryRaw`SELECT 1`;
      result.database = "ok";
      try {
        const [tables, migrations] = await Promise.all([
          db.$queryRaw<Array<{ tableName: string; present: boolean }>>`
            SELECT required.table_name AS "tableName",
                   to_regclass('public.' || quote_ident(required.table_name)) IS NOT NULL AS present
            FROM unnest(${requiredTables}::text[]) AS required(table_name)
            ORDER BY required.table_name
          `,
          db.$queryRaw<Array<{ count: number }>>`
            SELECT COUNT(*)::int AS count FROM "_prisma_migrations"
          `
        ]);
        const missingTables = tables.filter(table => !table.present).map(table => table.tableName);
        result.schema = {
          complete: missingTables.length === 0,
          migrationCount: migrations[0]?.count ?? null,
          missingTables
        };
        console.info("[health] database schema", result.schema);
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? String(error.code) : undefined;
        console.error("[health] schema diagnostic failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
          code
        });
      }
    } catch (error) {
      result.database = "error";
      result.status = "degraded";
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : undefined;
      console.error("[health] database probe failed", {
        errorName: error instanceof Error ? error.name : "UnknownError",
        code
      });
    }
  }

  return NextResponse.json(result, {
    status: result.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" }
  });
}
