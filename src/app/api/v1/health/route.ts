import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export const runtime = "nodejs";
export async function GET() {
  const result: {status:string;app:string;database:string;timestamp:string} = {
    status:"ok",app:"ok",database:"not_configured",timestamp:new Date().toISOString()
  };
  if(process.env.DATABASE_URL) {
    try { await db.$queryRaw`SELECT 1`; result.database="ok"; }
    catch { result.database="error"; result.status="degraded"; }
  }
  return NextResponse.json(result,{
    status:result.status==="ok"?200:503,
    headers:{"Cache-Control":"no-store"}
  });
}
