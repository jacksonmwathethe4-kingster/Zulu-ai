import { createHash, randomBytes } from "node:crypto";

export function createPersonalAccessToken() {
  const secret = randomBytes(32).toString("base64url");
  const token = "zulu_pat_" + secret;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return { token, tokenHash, tokenPrefix: token.slice(0, 16) };
}

export function hashPersonalAccessToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
