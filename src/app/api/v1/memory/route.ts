import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
export const runtime = "nodejs";
const createSchema = z.object({ content: z.string().trim().min(1).max(1000) });
const editSchema = z.object({ id: z.string().min(1), content: z.string().trim().min(1).max(1000) });
const deleteSchema = z.object({ id: z.string().min(1) });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { memoryEnabled: true, memories: { orderBy: { updatedAt: "desc" }, take: 100 } }
  });
  return NextResponse.json({ enabled: account?.memoryEnabled ?? false, memories: account?.memories ?? [] });
}
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Memory must be 1–1,000 characters." }, { status: 400 });
  const account = await db.user.findUnique({ where: { id: user.id }, select: { memoryEnabled: true } });
  if (!account?.memoryEnabled) return NextResponse.json({ error: "Turn on memory before saving anything." }, { status: 403 });
  const memory = await db.memoryItem.create({ data: { ownerId: user.id, content: parsed.data.content } });
  return NextResponse.json({ memory }, { status: 201 });
}
export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a memory ID and valid text." }, { status: 400 });
  const result = await db.memoryItem.updateMany({
    where: { id: parsed.data.id, ownerId: user.id },
    data: { content: parsed.data.content }
  });
  if (!result.count) return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  return NextResponse.json({ updated: true });
}
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a memory ID." }, { status: 400 });
  const result = await db.memoryItem.deleteMany({ where: { id: parsed.data.id, ownerId: user.id } });
  if (!result.count) return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
