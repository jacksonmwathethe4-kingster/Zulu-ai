import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";
export const runtime="nodejs";
const schema=z.object({
  email:z.string().email().max(254),
  password:z.string().min(10).max(128),
  name:z.string().trim().max(80).optional(),
  inviteCode:z.string().min(1).max(200)
});
export async function POST(request:NextRequest) {
  try {
    const parsed=schema.safeParse(await request.json());
    if(!parsed.success) return NextResponse.json({error:"Check the details and try again."},{status:400});
    const {email,password,name,inviteCode}=parsed.data;
    const expected=process.env.INVITE_CODE;
    if(!expected||inviteCode!==expected) return NextResponse.json({error:"Invalid invitation code."},{status:403});
    const normalized=email.toLowerCase();
    if(await db.user.findUnique({where:{email:normalized}}))
      return NextResponse.json({error:"An account with this email already exists."},{status:409});
    const passwordHash=await bcrypt.hash(password,12);
    const user=await db.user.create({data:{email:normalized,passwordHash,name:name||null}});
    await createSession(user.id);
    return NextResponse.json({user:{id:user.id,email:user.email,name:user.name}},{status:201});
  } catch {
    return NextResponse.json({error:"Registration is temporarily unavailable."},{status:503});
  }
}
