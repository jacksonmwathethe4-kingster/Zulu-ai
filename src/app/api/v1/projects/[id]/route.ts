import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { ownedProjectWhere } from "@/lib/project-access";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const updateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  instructions: z.string().max(4000).nullable().optional()
}).refine(value => Object.keys(value).length > 0);

export async function GET(_request: NextRequest, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { id } = await context.params;
  const project = await db.project.findFirst({
    where: { id, ...ownedProjectWhere(user.id) },
    select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
  });
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project });
}

export async function PATCH(request: NextRequest, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid project update." }, { status: 400 });
  const result = await db.project.updateMany({
    where: { id, ...ownedProjectWhere(user.id) },
    data: parsed.data
  });
  if (!result.count) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const project = await db.project.findFirst({
    where: { id, ...ownedProjectWhere(user.id) },
    select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
  });
  return NextResponse.json({ project });
}

export async function DELETE(_request: NextRequest, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { id } = await context.params;
  const result = await db.project.deleteMany({ where: { id, ...ownedProjectWhere(user.id) } });
  if (!result.count) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
