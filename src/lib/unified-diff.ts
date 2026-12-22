export type DiffLine = {
  kind: "context" | "add" | "remove";
  oldLine?: number;
  newLine?: number;
  text: string;
};

/**
 * Produces a bounded, line-oriented review diff. Returns null when the LCS
 * matrix would exceed the memory budget; callers should then offer full-file
 * before/after inspection instead of freezing the browser.
 */
export function buildLineDiff(original: string, proposed: string, maxCells = 300_000): DiffLine[] | null {
  const oldLines = original.replace(/\r\n/g, "\n").split("\n");
  const newLines = proposed.replace(/\r\n/g, "\n").split("\n");
  const rows = oldLines.length + 1;
  const columns = newLines.length + 1;
  if (rows * columns > maxCells) return null;

  const matrix = new Uint16Array(rows * columns);
  for (let oldIndex = oldLines.length - 1; oldIndex >= 0; oldIndex--) {
    for (let newIndex = newLines.length - 1; newIndex >= 0; newIndex--) {
      const cell = oldIndex * columns + newIndex;
      matrix[cell] = oldLines[oldIndex] === newLines[newIndex]
        ? matrix[(oldIndex + 1) * columns + newIndex + 1] + 1
        : Math.max(matrix[(oldIndex + 1) * columns + newIndex], matrix[oldIndex * columns + newIndex + 1]);
    }
  }

  const diff: DiffLine[] = [];
  let oldIndex = 0;
  let newIndex = 0;
  while (oldIndex < oldLines.length || newIndex < newLines.length) {
    if (oldIndex < oldLines.length && newIndex < newLines.length && oldLines[oldIndex] === newLines[newIndex]) {
      diff.push({ kind: "context", oldLine: oldIndex + 1, newLine: newIndex + 1, text: oldLines[oldIndex] });
      oldIndex++;
      newIndex++;
      continue;
    }
    const removeScore = oldIndex < oldLines.length ? matrix[(oldIndex + 1) * columns + newIndex] : -1;
    const addScore = newIndex < newLines.length ? matrix[oldIndex * columns + newIndex + 1] : -1;
    if (oldIndex < oldLines.length && (newIndex >= newLines.length || removeScore >= addScore)) {
      diff.push({ kind: "remove", oldLine: oldIndex + 1, text: oldLines[oldIndex] });
      oldIndex++;
    } else if (newIndex < newLines.length) {
      diff.push({ kind: "add", newLine: newIndex + 1, text: newLines[newIndex] });
      newIndex++;
    }
  }
  return diff;
}
