import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const packageJsonPath = path.join(rootDir, "package.json");
const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));

const extensionName = packageJson.name;
const extensionVersion = packageJson.version;
const vsixName = `${extensionName}-${extensionVersion}.vsix`;
const vsixPath = path.join(rootDir, vsixName);

const tokenOpenVsxPath = path.resolve(rootDir, "..", "tokenOpenVSX.txt");
const tokenVsCodePath = path.resolve(rootDir, "..", "tokenVSCode.txt");

function readToken(filePath, label) {
  if (!existsSync(filePath)) {
    throw new Error(`${label} token file not found: ${filePath}`);
  }

  const token = readFileSync(filePath, "utf8").trim();
  if (!token) {
    throw new Error(`${label} token file is empty: ${filePath}`);
  }

  return token;
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const cmd = process.platform === "win32" && command === "npx" ? "npx.cmd" : command;
    const child = spawn(cmd, args, { stdio: "inherit" });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed (${code}): ${command} ${args.join(" ")}`));
      }
    });
  });
}

async function main() {
  const openVsxToken = readToken(tokenOpenVsxPath, "Open VSX");
  const vsCodeToken = readToken(tokenVsCodePath, "VS Code Marketplace");

  console.log(`Packaging VSIX: ${vsixName}`);
  await run("npx", ["@vscode/vsce", "package", "--out", vsixPath]);

  console.log("Publishing to Open VSX...");
  await run("npx", ["ovsx", "publish", vsixPath, "-p", openVsxToken]);

  console.log("Publishing to VS Code Marketplace...");
  await run("npx", [
    "@vscode/vsce",
    "publish",
    "--packagePath",
    vsixPath,
    "--pat",
    vsCodeToken,
  ]);

  console.log("Publish completed in both marketplaces.");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
