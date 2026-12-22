import { beforeEach, describe, expect, it } from "vitest";
import { allowedAgentPath, createProposalToken, readProposalToken } from "./agent-proposal";

beforeEach(() => {
  process.env.SESSION_SECRET = "test-session-secret-with-at-least-thirty-two-characters";
});

describe("coding-agent proposal safety", () => {
  it("allows ordinary source files", () => {
    expect(allowedAgentPath("src/app/page.tsx")).toBe(true);
    expect(allowedAgentPath("README.md")).toBe(true);
  });

  it("blocks traversal, secrets, workflows, dependencies and lockfiles", () => {
    expect(allowedAgentPath("../.env")).toBe(false);
    expect(allowedAgentPath(".env.production")).toBe(false);
    expect(allowedAgentPath("src/secrets.ts")).toBe(false);
    expect(allowedAgentPath(".github/workflows/deploy.yml")).toBe(false);
    expect(allowedAgentPath("node_modules/pkg/index.js")).toBe(false);
    expect(allowedAgentPath("package-lock.json")).toBe(false);
  });

  it("round-trips a signed, owner-bound proposal", () => {
    const token = createProposalToken({
      ownerId: "user-1",
      repository: "owner/repo",
      baseBranch: "main",
      baseSha: "a".repeat(40),
      branch: "zulu-ai/agent-abcd1234",
      changes: [{ path: "src/app/page.tsx", content: "export default 1", summary: "test", originalSha: "b".repeat(40) }]
    });
    expect(readProposalToken(token)?.ownerId).toBe("user-1");
  });

  it("rejects a tampered proposal signature", () => {
    const token = createProposalToken({
      ownerId: "user-1",
      repository: "owner/repo",
      baseBranch: "main",
      baseSha: "a".repeat(40),
      branch: "zulu-ai/agent-abcd1234",
      changes: [{ path: "src/app/page.tsx", content: "export default 1", summary: "test", originalSha: "b".repeat(40) }]
    });
    const [payload, signature] = token.split(".");
    const changed = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    expect(readProposalToken(payload + "." + changed)).toBeNull();
  });
});
