export type CitationAudit = {
  citationIds: number[];
  invalidCitationIds: number[];
  uncitedClaimCount: number;
  formatChecked: true;
};

export function auditResearchCitations(
  answer: string,
  sourceIds: number[]
): CitationAudit {
  const valid = new Set(sourceIds);
  const matches = [...answer.matchAll(/\[(\d{1,4})\]/g)];
  const citationIds = [...new Set(matches.map(match => Number(match[1])).filter(Number.isFinite))];
  const invalidCitationIds = citationIds.filter(id => !valid.has(id));

  const sentences = answer
    .split(/(?<=[.!?])\s+|\n+/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length >= 45 && /\b(is|are|was|were|has|have|had|shows|found|finds|suggests|indicates|increased|decreased|caused|leads|means|reported|demonstrates)\b/i.test(sentence));
  const uncitedClaimCount = sentences.filter(sentence => !/\[\d{1,4}\]/.test(sentence)).length;

  return {
    citationIds,
    invalidCitationIds,
    uncitedClaimCount,
    formatChecked: true
  };
}
