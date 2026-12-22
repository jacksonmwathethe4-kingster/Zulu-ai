import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";
export const runtime="nodejs";
const schema=z.object({email:z.string().email().max(254),password:z.string().min(1).max(128)});
export async function POST(request:NextRequest) {
  try {
    const parsed=schema.safeParse(await request.json());
    if(!parsed.success) return NextResponse.json({error:"Invalid email or password."},{status:400});
    const user=await db.user.findUnique({where:{email:parsed.data.email.toLowerCase()}});
    if(!user||!(await bcrypt.compare(parsed.data.password,user.passwordHash)))
      return NextResponse.json({error:"Invalid email or password."},{status:401});
    await createSession(user.id);
    return NextResponse.json({user:{id:user.id,email:user.email,name:user.name}});
  } catch {
    return NextResponse.json({error:"Sign-in is temporarily unavailable."},{status:503});
  }
}
