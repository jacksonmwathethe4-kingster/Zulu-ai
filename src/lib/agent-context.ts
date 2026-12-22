export type AgentTreeEntry = { path: string; type: string; size?: number; mode?: string };

const ignored = /(^|\/)(\.git|node_modules|\.next|dist|build|coverage|vendor)(\/|$)/i;
const sourceFile = /\.(md|mdx|txt|json|ts|tsx|js|jsx|mjs|cjs|css|scss|html|yml|yaml|toml|sql|prisma|py|go|rs|java|kt|swift|sh)$/i;

export function rankAgentContextPaths(entries: AgentTreeEntry[], task: string, limit = 8) {
  const keywords = task.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 2);
  return entries
    .filter(entry => entry.type === "blob" && entry.size !== undefined && entry.size <= 20000 && sourceFile.test(entry.path) && !ignored.test(entry.path))
    .sort((a, b) => {
      const score = (path: string) => {
        const lower = path.toLowerCase();
        let value = 0;
        if (/^(readme\.md|package\.json|tsconfig\.json|pyproject\.toml|cargo\.toml)$/i.test(path)) value += 12;
        if (/(^|\/)(src|app|lib|server|api)(\/|$)/.test(lower)) value += 4;
        if (/(^|\/)(page|layout|route|index|main|app)\.(tsx?|jsx?)$/i.test(path)) value += 3;
        value += keywords.filter(word => lower.includes(word)).length * 5;
        return value;
      };
      return score(b.path) - score(a.path);
    })
    .slice(0, limit)
    .map(entry => entry.path);
}

export function discoverImportedAgentPaths(
  sourceFiles: Array<{ path: string; content: string }>,
  availablePaths: string[],
  limit = 8
) {
  const available = new Set(availablePaths);
  const discovered: string[] = [];
  const extensions = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];
  for (const file of sourceFiles) {
    const pattern = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\()\s*["']([^"']+)["']/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(file.content)) && discovered.length < limit) {
      const specifier = match[1];
      if (!specifier.startsWith(".") && !specifier.startsWith("@/")) continue;
      const base = specifier.startsWith("@/")
        ? "src/" + specifier.slice(2)
        : file.path.slice(0, file.path.lastIndexOf("/") + 1) + specifier;
      const normalized: string[] = [];
      for (const part of base.split("/")) {
        if (!part || part === ".") continue;
        if (part === "..") normalized.pop();
        else normalized.push(part);
      }
      const candidateBase = normalized.join("/");
      const resolved = extensions.map(extension => candidateBase + extension).find(path => available.has(path));
      if (resolved && !sourceFiles.some(source => source.path === resolved) && !discovered.includes(resolved)) {
        discovered.push(resolved);
      }
    }
  }
  return discovered;
}
