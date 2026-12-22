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

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const projects = await db.project.findMany({
    where: ownedProjectWhere(user.id),
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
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
