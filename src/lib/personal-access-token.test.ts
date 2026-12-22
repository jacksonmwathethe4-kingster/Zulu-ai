import { describe, expect, it } from "vitest";
import { createPersonalAccessToken, hashPersonalAccessToken } from "./personal-access-token";

describe("personal access tokens", () => {
  it("creates a high-entropy, prefixed token and stores only a digest", () => {
    const created = createPersonalAccessToken();
    expect(created.token).toMatch(/^zulu_pat_[A-Za-z0-9_-]{40,}$/);
    expect(created.tokenPrefix).toBe(created.token.slice(0, 16));
    expect(created.tokenHash).not.toBe(created.token);
    expect(created.tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("hashes the same token consistently for lookup", () => {
    const created = createPersonalAccessToken();
    expect(hashPersonalAccessToken(created.token)).toBe(created.tokenHash);
  });

  it("generates different credentials on each issuance", () => {
    const first = createPersonalAccessToken();
    const second = createPersonalAccessToken();
    expect(second.token).not.toBe(first.token);
    expect(second.tokenHash).not.toBe(first.tokenHash);
  });
});
