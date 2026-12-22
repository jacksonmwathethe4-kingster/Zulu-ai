import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { ownedProjectWhere } from "@/lib/project-access";

export const runtime = "nodejs";
const createSchema = z.object({
  name: z.string().trim().min(1).max(100),
  instructions: z.string().max(4000).optional()
});
const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(100).optional(),
  instructions: z.string().max(4000).nullable().optional()
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const projects = await db.project.findMany({
    where: ownedProjectWhere(user.id),
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, name: true, instructions: true, createdAt: true, updatedAt: true,
      _count: { select: { conversations: true } }
    }
  });
  return NextResponse.json({ projects });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "A valid project name is required." }, { status: 400 });
  const project = await db.project.create({
    data: { ...parsed.data, ownerId: user.id },
    select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
  });
  return NextResponse.json({ project }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.name && parsed.data.instructions === undefined)) {
    return NextResponse.json({ error: "Provide a project name or instructions to update." }, { status: 400 });
  }
  const existing = await db.project.findFirst({ where: { id: parsed.data.id, ownerId: user.id } });
  if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const project = await db.project.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.instructions !== undefined ? { instructions: parsed.data.instructions } : {})
    },
    select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
  });
  return NextResponse.json({ project });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Project ID is required." }, { status: 400 });
  const existing = await db.project.findFirst({ where: { id, ownerId: user.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  await db.project.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true });
}
