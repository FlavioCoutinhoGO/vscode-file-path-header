import * as path from "node:path";
import * as os from "node:os";
import { fileURLToPath } from "node:url";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { runTests } from "@vscode/test-electron";

function resolveLocalVsCodeExecutable(): string | undefined {
  // Use local executable only when explicitly provided.
  return process.env.VSCODE_EXECUTABLE_PATH;
}

function assertNoRunningVsCodeInstances(): void {
  if (process.platform !== "win32") {
    return;
  }

  const output = execSync('tasklist /FI "IMAGENAME eq Code.exe" /FO CSV /NH', {
    encoding: "utf8"
  }).trim();

  if (output.includes('"Code.exe"')) {
    throw new Error("Close all running VS Code windows/processes before executing npm test.");
  }
}

function configureIsolatedUserSettings(userDataDir: string): void {
  const userDir = path.join(userDataDir, "User");
  mkdirSync(userDir, { recursive: true });

  const settings = {
    "chat.mcp.enabled": false,
    "chat.mcp.discovery.enabled": false,
    "chat.mcp.gallery": null,
    "chat.agent.enabled": false,
    "chat.commandCenter.enabled": false,
    "extensions.autoCheckUpdates": false,
    "extensions.autoUpdate": false
  };

  writeFileSync(path.join(userDir, "settings.json"), JSON.stringify(settings, null, 2), "utf8");
}

async function main(): Promise<void> {
  try {
    // Some environments set this globally, which breaks launching VS Code as GUI app.
    delete process.env.ELECTRON_RUN_AS_NODE;
    assertNoRunningVsCodeInstances();

    const dirname = path.dirname(fileURLToPath(import.meta.url));
    const extensionDevelopmentPath = path.resolve(dirname, "../../");
    const extensionTestsPath = path.resolve(dirname, "./suite/index.js");
    const vscodeExecutablePath = resolveLocalVsCodeExecutable();
    const userDataDir = mkdtempSync(path.join(os.tmpdir(), "fph-vscode-test-"));
    const extensionsDir = path.join(userDataDir, "extensions");
    configureIsolatedUserSettings(userDataDir);

    await runTests({
      extensionDevelopmentPath,
      extensionTestsPath,
      launchArgs: [
        "--new-window",
        "--disable-extensions",
        "--disable-extension=vscode.git",
        "--disable-extension=vscode.github",
        "--disable-extension=vscode.prompt-basics",
        "--disable-extension=vscode.mermaid-chat-features",
        "--disable-extension=GitHub.copilot",
        "--disable-extension=GitHub.copilot-chat",
        "--disable-extension=ms-vscode.vscode-chat-extension-pack",
        `--user-data-dir=${userDataDir}`,
        `--extensions-dir=${extensionsDir}`
      ],
      ...(vscodeExecutablePath ? { vscodeExecutablePath } : {})
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.error("Failed to run tests:", message);
    process.exit(1);
  }
}

void main();
