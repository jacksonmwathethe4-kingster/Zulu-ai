import * as vscode from "vscode";
import { lstat, realpath, readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";

type Repository = { repository: string; url: string; defaultBranch: string; files: Array<{ path: string }> };
type Change = { path: string; summary: string; original: string; proposed: string };
type Proposal = { proposalToken: string; branch: string; changes: Change[] };
type Applied = { branch: string; branchUrl: string; commitUrl: string; commitSha: string };
type CheckResult = { status: string; conclusion: string | null; message?: string; run?: { url?: string; name?: string; runNumber?: number }; jobs?: Array<{ name?: string; status?: string; conclusion?: string | null; steps?: Array<{ name?: string; status?: string; conclusion?: string | null }> }> };

const previewContent = new Map<string, string>();

function serverUrl() {
  const configured = vscode.workspace.getConfiguration("zuluAI").get<string>("serverUrl", "https://zulu-ai.onrender.com");
  const parsed = new URL(configured);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new Error("ZULU AI server URL must use HTTPS.");
  }
  return parsed.toString().replace(/\/$/, "");
}

async function request<T>(context: vscode.ExtensionContext, path: string, init: RequestInit = {}): Promise<T> {
  const token = await context.secrets.get("zuluAiAccessToken");
  if (!token) throw new Error("Connect ZULU AI first.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", "Bearer " + token);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(serverUrl() + path, { ...init, headers });
  const data = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(data.error || "ZULU AI request failed (" + response.status + ").");
  return data;
}

function outputPanel() {
  const channel = vscode.window.createOutputChannel("ZULU AI");
  return channel;
}

export function activate(context: vscode.ExtensionContext) {
  const output = outputPanel();
  const provider: vscode.TextDocumentContentProvider = {
    provideTextDocumentContent(uri) {
      return previewContent.get(uri.toString()) || "";
    }
  };
  context.subscriptions.push(output, vscode.workspace.registerTextDocumentContentProvider("zulu-preview", provider));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.connect", async () => {
    try {
      const url = await vscode.window.showInputBox({
        prompt: "ZULU AI server URL",
        value: vscode.workspace.getConfiguration("zuluAI").get<string>("serverUrl", "https://zulu-ai.onrender.com"),
        ignoreFocusOut: true
      });
      if (!url) return;
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        throw new Error("Use an HTTPS ZULU AI server URL.");
      }
      const token = await vscode.window.showInputBox({
        prompt: "Paste the one-time ZULU AI VS Code token. It will be stored in VS Code SecretStorage.",
        password: true,
        ignoreFocusOut: true
      });
      if (!token) return;
      const normalized = parsed.toString().replace(/\/$/, "");
      const response = await fetch(normalized + "/api/v1/agent/repository", {
        headers: { Authorization: "Bearer " + token }
      });
      const data = await response.json().catch(() => ({})) as Repository & { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not verify this token.");
      await vscode.workspace.getConfiguration("zuluAI").update("serverUrl", normalized, vscode.ConfigurationTarget.Global);
      await context.secrets.store("zuluAiAccessToken", token);
      await context.globalState.update("zuluAiLastRepository", data.repository);
      vscode.window.showInformationMessage("Connected to " + data.repository + " (" + data.defaultBranch + ").");
    } catch (error) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : "ZULU AI connection failed.");
    }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.disconnect", async () => {
    await context.secrets.delete("zuluAiAccessToken");
    await context.globalState.update("zuluAiProposalToken", undefined);
    await context.globalState.update("zuluAiProposalBranch", undefined);
    await context.globalState.update("zuluAiProposalChanges", undefined);
    await context.globalState.update("zuluAiAppliedBranch", undefined);
    vscode.window.showInformationMessage("Disconnected from ZULU AI. You can revoke the token in ZULU AI settings.");
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.inspectRepository", async () => {
    try {
      const repo = await request<Repository>(context, "/api/v1/agent/repository");
      output.clear();
      output.appendLine("Repository: " + repo.repository);
      output.appendLine("Default branch: " + repo.defaultBranch);
      output.appendLine("Files indexed: " + repo.files.length);
      output.appendLine("");
      repo.files.forEach(file => output.appendLine(file.path));
      output.show(true);
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Repository inspection failed."); }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.plan", async () => {
    const task = await vscode.window.showInputBox({ prompt: "What should ZULU AI plan?", placeHolder: "Describe the coding task…" , ignoreFocusOut: true });
    if (!task) return;
    try {
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "ZULU AI is inspecting the repository…" }, async () => {
        const result = await request<{ repository: string; branch: string; filesReviewed: string[]; plan: string; provider: string; model: string }>(context, "/api/v1/agent/plan", {
          method: "POST", body: JSON.stringify({ task })
        });
        output.clear();
        output.appendLine("ZULU AI · READ-ONLY IMPLEMENTATION PLAN");
        output.appendLine("Repository: " + result.repository + " · " + result.branch);
        output.appendLine("Model: " + result.provider + " · " + result.model);
        output.appendLine("Files inspected: " + result.filesReviewed.join(", "));
        output.appendLine("");
        output.appendLine(result.plan);
        output.show(true);
      });
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Planning failed."); }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.propose", async () => {
    const task = await vscode.window.showInputBox({ prompt: "What changes should ZULU AI propose?", placeHolder: "Describe the exact change…" , ignoreFocusOut: true });
    if (!task) return;
    try {
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Generating a bounded proposal…" }, async () => {
        const proposal = await request<Proposal>(context, "/api/v1/agent/propose", {
          method: "POST", body: JSON.stringify({ task })
        });
        await context.globalState.update("zuluAiProposalToken", proposal.proposalToken);
        await context.globalState.update("zuluAiProposalBranch", proposal.branch);
        await context.globalState.update("zuluAiProposalChanges", proposal.changes);
        for (const change of proposal.changes) {
          const before = vscode.Uri.parse("zulu-preview:/" + encodeURIComponent(change.path) + "?side=before");
          const after = vscode.Uri.parse("zulu-preview:/" + encodeURIComponent(change.path) + "?side=after");
          previewContent.set(before.toString(), change.original);
          previewContent.set(after.toString(), change.proposed);
          await vscode.commands.executeCommand("vscode.diff", before, after, "ZULU AI · " + change.path);
        }
        output.clear();
        output.appendLine("Proposal: " + proposal.branch);
        output.appendLine("Review each opened diff tab. No GitHub changes have been made.");
        proposal.changes.forEach(change => output.appendLine("- " + change.path + ": " + change.summary));
        output.appendLine("");
        output.appendLine("When you have reviewed every diff, run: ZULU AI: Apply Approved Proposal to GitHub Branch");
        output.show(true);
        vscode.window.showInformationMessage("Proposal ready. Review the diff tabs before applying.");
      });
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Proposal generation failed."); }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.applyLocal", async () => {
    const changes = await context.globalState.get<Change[]>("zuluAiProposalChanges");
    if (!changes?.length) {
      vscode.window.showWarningMessage("Generate and review a proposal first.");
      return;
    }
    const folders = vscode.workspace.workspaceFolders || [];
    if (!folders.length) {
      vscode.window.showWarningMessage("Open a local project folder in VS Code first.");
      return;
    }
    const selected = folders.length === 1
      ? folders[0]
      : (await vscode.window.showQuickPick(
          folders.map(folder => ({ label: folder.name, description: folder.uri.fsPath, folder })),
          { placeHolder: "Choose the local project folder to update" }
        ))?.folder;
    if (!selected) return;
    if (selected.uri.scheme !== "file") {
      vscode.window.showErrorMessage("Local apply currently supports folders on the local file system.");
      return;
    }

    try {
      const rootPath = await realpath(selected.uri.fsPath);
      const prepared: Array<{ target: string; original: string; proposed: string; path: string }> = [];
      for (const change of changes) {
        const normalized = change.path.replace(/\\/g, "/");
        const parts = normalized.split("/");
        if (!normalized || normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized) ||
            parts.some(part => !part || part === "." || part === "..") ||
            parts.some(part => part === ".git" || /^\.env($|\.)/i.test(part) || /^(secrets?|credentials?)$/i.test(part))) {
          throw new Error("Blocked unsafe repository path: " + change.path);
        }
        const target = path.resolve(rootPath, ...parts);
        const relative = path.relative(rootPath, target);
        if (!relative || relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
          throw new Error("Blocked path outside the selected workspace: " + change.path);
        }
        let cursor = rootPath;
        for (const part of parts) {
          cursor = path.join(cursor, part);
          const info = await lstat(cursor);
          if (info.isSymbolicLink()) throw new Error("Symbolic links are not allowed: " + change.path);
        }
        const info = await lstat(target);
        if (!info.isFile()) throw new Error("Only existing regular files can be updated: " + change.path);
        const actual = await realpath(target);
        const actualRelative = path.relative(rootPath, actual);
        if (actualRelative === ".." || actualRelative.startsWith(".." + path.sep) || path.isAbsolute(actualRelative)) {
          throw new Error("Blocked file outside the selected workspace: " + change.path);
        }
        const current = await readFile(target, "utf8");
        if (current !== change.original) {
          throw new Error("Local file has changed since the proposal was generated: " + change.path + ". Generate a fresh proposal.");
        }
        prepared.push({ target, original: current, proposed: change.proposed, path: change.path });
      }

      const choice = await vscode.window.showWarningMessage(
        "Apply " + prepared.length + " reviewed change(s) to the local folder " + selected.name + "? This edits local files only; it does not commit, push, or run code.",
        { modal: true },
        "Apply reviewed files"
      );
      if (choice !== "Apply reviewed files") return;

      const written: typeof prepared = [];
      try {
        for (const file of prepared) {
          await writeFile(file.target, file.proposed, "utf8");
          written.push(file);
        }
      } catch (error) {
        for (const file of written.reverse()) {
          try { await writeFile(file.target, file.original, "utf8"); } catch { /* Report the original write failure below. */ }
        }
        throw error;
      }

      await context.workspaceState.update("zuluAiLastLocalFolder", selected.uri.fsPath);
      output.appendLine("Applied " + prepared.length + " reviewed file change(s) to " + selected.uri.fsPath);
      prepared.forEach(file => output.appendLine("Updated: " + file.path));
      output.appendLine("No commands or project code were executed.");
      output.show(true);
      const first = await vscode.workspace.openTextDocument(vscode.Uri.file(prepared[0].target));
      await vscode.window.showTextDocument(first);
      vscode.window.showInformationMessage("Applied " + prepared.length + " approved change(s) to your local VS Code workspace.");
    } catch (error) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : "Could not apply changes to the local workspace.");
    }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.apply", async () => {
    const proposalToken = await context.globalState.get<string>("zuluAiProposalToken");
    const branch = await context.globalState.get<string>("zuluAiProposalBranch");
    if (!proposalToken || !branch) {
      vscode.window.showWarningMessage("Generate and review a proposal first.");
      return;
    }
    const choice = await vscode.window.showWarningMessage(
      "Apply the exact reviewed proposal to a new GitHub branch? The default branch will not be changed.",
      { modal: true }, "Create isolated branch"
    );
    if (choice !== "Create isolated branch") return;
    try {
      const applied = await request<Applied>(context, "/api/v1/agent/apply", {
        method: "POST", body: JSON.stringify({ proposalToken, approved: true })
      });
      await context.globalState.update("zuluAiProposalToken", undefined);
      await context.globalState.update("zuluAiAppliedBranch", applied.branch);
      output.appendLine("Created branch: " + applied.branch);
      output.appendLine("Commit: " + applied.commitSha);
      output.appendLine(applied.branchUrl);
      output.show(true);
      vscode.window.showInformationMessage("Approved changes committed to an isolated GitHub branch.");
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Could not apply proposal."); }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.createPullRequest", async () => {
    const branch = await context.globalState.get<string>("zuluAiAppliedBranch");
    if (!branch) { vscode.window.showWarningMessage("Apply an approved proposal first."); return; }
    const choice = await vscode.window.showWarningMessage("Create a DRAFT pull request for " + branch + "?", { modal: true }, "Create draft PR");
    if (choice !== "Create draft PR") return;
    try {
      const pr = await request<{ url: string; number: number; draft: boolean }>(context, "/api/v1/agent/pull-request", {
        method: "POST", body: JSON.stringify({ branch })
      });
      output.appendLine("Draft pull request #" + pr.number + ": " + pr.url);
      output.show(true);
      vscode.window.showInformationMessage("Draft pull request created.");
      await vscode.env.openExternal(vscode.Uri.parse(pr.url));
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Could not create draft PR."); }
  }));

  context.subscriptions.push(vscode.commands.registerCommand("zulu.checks", async () => {
    const branch = await context.globalState.get<string>("zuluAiAppliedBranch");
    if (!branch) { vscode.window.showWarningMessage("No approved ZULU AI branch is saved in this VS Code workspace."); return; }
    try {
      const result = await request<CheckResult>(context, "/api/v1/agent/checks?branch=" + encodeURIComponent(branch));
      output.clear();
      output.appendLine("Branch: " + branch);
      output.appendLine("Status: " + (result.conclusion || result.status));
      if (result.message) output.appendLine(result.message);
      if (result.run?.url) output.appendLine(result.run.url);
      for (const job of result.jobs || []) {
        output.appendLine("");
        output.appendLine((job.name || "Job") + ": " + (job.conclusion || job.status));
        for (const step of job.steps || []) output.appendLine("  " + step.name + ": " + (step.conclusion || step.status));
      }
      output.show(true);
    } catch (error) { vscode.window.showErrorMessage(error instanceof Error ? error.message : "Could not read GitHub Actions."); }
  }));
}

export function deactivate() {}
