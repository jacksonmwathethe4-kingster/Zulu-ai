import { describe, expect, it } from "vitest";
import { ownedProjectWhere } from "./project-access";

describe("project ownership filter", () => {
  it("always scopes project queries to the authenticated owner", () => {
    expect(ownedProjectWhere("user-a")).toEqual({ ownerId: "user-a" });
  });

  it("does not reuse another user's identity", () => {
    const first = ownedProjectWhere("user-a");
    const second = ownedProjectWhere("user-b");
    expect(first.ownerId).not.toBe(second.ownerId);
  });
});
