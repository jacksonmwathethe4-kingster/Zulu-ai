import { describe, expect, it } from "vitest";
import { buildLineDiff } from "./unified-diff";

describe("buildLineDiff", () => {
  it("marks additions, removals and unchanged context with line numbers", () => {
    expect(buildLineDiff("one\ntwo\nthree", "one\nTWO\nthree")).toEqual([
      { kind: "context", oldLine: 1, newLine: 1, text: "one" },
      { kind: "remove", oldLine: 2, text: "two" },
      { kind: "add", newLine: 2, text: "TWO" },
      { kind: "context", oldLine: 3, newLine: 3, text: "three" }
    ]);
  });

  it("handles inserted and deleted lines", () => {
    expect(buildLineDiff("alpha\ngamma", "alpha\nbeta\ngamma")).toEqual([
      { kind: "context", oldLine: 1, newLine: 1, text: "alpha" },
      { kind: "add", newLine: 2, text: "beta" },
      { kind: "context", oldLine: 2, newLine: 3, text: "gamma" }
    ]);
  });

  it("returns null rather than allocating an unbounded matrix", () => {
    expect(buildLineDiff("a\n".repeat(800), "b\n".repeat(800))).toBeNull();
  });

  it("normalizes CRLF line endings", () => {
    expect(buildLineDiff("a\r\nb\r\n", "a\nb\n")).toEqual([
      { kind: "context", oldLine: 1, newLine: 1, text: "a" },
      { kind: "context", oldLine: 2, newLine: 2, text: "b" },
      { kind: "context", oldLine: 3, newLine: 3, text: "" }
    ]);
  });
});
