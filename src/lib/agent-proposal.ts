import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export type AgentFileChange = {
  path: string;
  content: string;
  summary: string;
  originalSha: string;
};

export type SignedAgentProposal = {
  ownerId: string;
  repository: string;
  baseBranch: string;
  baseSha: string;
  branch: string;
  changes: AgentFileChange[];
  expiresAt: number;
};

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Proposal signing is not configured.");
  return createHmac("sha256", secret).update("zulu-agent-proposal-v1").digest();
}

export function createProposalToken(proposal: Omit<SignedAgentProposal, "expiresAt">) {
  const payload: SignedAgentProposal = { ...proposal, expiresAt: Date.now() + 15 * 60 * 1000 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", key()).update(encoded).digest("base64url");
  return encoded + "." + signature;
}

export function readProposalToken(token: string): SignedAgentProposal | null {
  try {
    const [encoded, supplied] = token.split(".");
    if (!encoded || !supplied) return null;
    const expected = createHmac("sha256", key()).update(encoded).digest();
    const actual = Buffer.from(supplied, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const proposal = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SignedAgentProposal;
    if (!proposal.ownerId || !proposal.repository || !proposal.baseBranch || !proposal.baseSha ||
        !/^zulu-ai\/agent-[a-f0-9-]{6,40}$/.test(proposal.branch) ||
        !Array.isArray(proposal.changes) || proposal.changes.length < 1 || proposal.changes.length > 5 ||
        proposal.expiresAt < Date.now()) return null;
    return proposal;
  } catch { return null; }
}

export function newAgentBranch() {
  return "zulu-ai/agent-" + randomUUID().slice(0, 8);
}

export function allowedAgentPath(path: string) {
  if (!path || path.length > 220 || path.startsWith("/") || path.includes("\\") ||
      path.split("/").some(part => !part || part === "." || part === "..")) return false;
  if (/^(\.env|.*\.pem|.*\.key|.*secret.*|.*credential.*)$/i.test(path.split("/").pop() || "")) return false;
  if (/(^|\/)(\.git|node_modules|\.next|dist|build|coverage|vendor)(\/|$)/i.test(path)) return false;
  if (/^(\.github|\.husky|prisma\/migrations)(\/|$)/i.test(path)) return false;
  if (/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/i.test(path)) return false;
  return /\.(md|mdx|txt|json|ts|tsx|js|jsx|mjs|cjs|css|scss|html|yml|yaml|toml|sql|prisma|py|go|rs|java|kt|swift|sh)$/i.test(path);
}
