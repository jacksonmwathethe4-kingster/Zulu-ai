import { describe, expect, it } from "vitest";
import { auditResearchCitations } from "./research-citations";

describe("auditResearchCitations", () => {
  it("collects unique valid citation IDs", () => {
    expect(auditResearchCitations("The study reports a change [1]. Another result [1].", [1, 2]).citationIds).toEqual([1]);
  });

  it("flags citation IDs that were not returned by research sources", () => {
    expect(auditResearchCitations("The paper reports a result [9].", [1]).invalidCitationIds).toEqual([9]);
  });

  it("counts substantial factual sentences without a citation marker", () => {
    const result = auditResearchCitations("The study reports that the measured outcome increased across the entire observation period.", [1]);
    expect(result.uncitedClaimCount).toBe(1);
  });

  it("does not claim to verify whether a citation supports a claim", () => {
    expect(auditResearchCitations("A claim [1].", [1]).formatChecked).toBe(true);
  });
});
