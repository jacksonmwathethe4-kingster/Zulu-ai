import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
const COOKIE = "zulu_session";
function signingKey() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(value);
}
export async function createSession(userId: string) {
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.session.create({ data: { id, userId, expiresAt } });
  const token = await new SignJWT({ sid: id, sub: userId })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(signingKey());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", expires: expiresAt
  });
}
export async function getCurrentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey());
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null;
    const session = await db.session.findUnique({
      where: { id: payload.sid }, include: { user: true }
    });
    if (!session || session.userId !== payload.sub || session.expiresAt < new Date()) return null;
    return { id: session.user.id, email: session.user.email, name: session.user.name, role: session.user.role };
  } catch { return null; }
}
export async function destroySession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, signingKey());
      if (typeof payload.sid === "string") await db.session.deleteMany({ where: { id: payload.sid } });
    } catch { /* Invalid or expired cookie. */ }
  }
  (await cookies()).delete(COOKIE);
}
