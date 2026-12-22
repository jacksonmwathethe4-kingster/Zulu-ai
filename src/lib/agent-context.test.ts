import { describe, expect, it } from "vitest";
import { discoverImportedAgentPaths, rankAgentContextPaths } from "./agent-context";

describe("coding-agent repository context", () => {
  it("prioritizes task-related source files and useful project entrypoints", () => {
    const paths = rankAgentContextPaths([
      { path: "src/app/api/users/route.ts", type: "blob", size: 1000 },
      { path: "src/lib/billing.ts", type: "blob", size: 1000 },
      { path: "README.md", type: "blob", size: 1000 },
      { path: "node_modules/pkg/index.js", type: "blob", size: 1000 },
      { path: "assets/large.png", type: "blob", size: 1000 }
    ], "change billing subscription routes", 3);
    expect(paths).toContain("src/lib/billing.ts");
    expect(paths).not.toContain("node_modules/pkg/index.js");
    expect(paths).not.toContain("assets/large.png");
  });

  it("follows relative and @/ alias imports without returning external packages", () => {
    const found = discoverImportedAgentPaths([
      { path: "src/app/page.tsx", content: 'import { Panel } from "@/components/panel";\nimport { helper } from "../lib/helper";\nimport React from "react";' }
    ], [
      "src/components/panel.tsx",
      "src/lib/helper.ts",
      "src/app/lib/helper.ts",
      "node_modules/react/index.js"
    ]);
    expect(found).toEqual(["src/components/panel.tsx", "src/lib/helper.ts"]);
  });

  it("normalizes parent-directory imports and avoids duplicates", () => {
    const found = discoverImportedAgentPaths([
      { path: "src/features/a/page.tsx", content: 'import "../shared"; import "../shared";' }
    ], ["src/features/shared/index.ts"]);
    expect(found).toEqual(["src/features/shared/index.ts"]);
  });
});
