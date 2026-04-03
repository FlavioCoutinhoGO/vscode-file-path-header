import { spawnSync } from "node:child_process";

function runShell(command, options = {}) {
  return spawnSync(command, {
    shell: true,
    stdio: "inherit",
    ...options
  });
}

function main() {
  // Best effort: ignore failures when Code.exe is not running.
  if (process.platform === "win32") {
    runShell("taskkill /F /IM Code.exe", { stdio: "ignore" });
  } else {
    runShell("pkill -f code", { stdio: "ignore" });
  }

  const testRun = runShell("npm run test:integration");
  if (testRun.status !== 0) {
    process.exit(testRun.status ?? 1);
  }
}

main();
