import * as path from "node:path";
import { fileURLToPath } from "node:url";
import Mocha from "mocha";
import fg from "fast-glob";

export function run(): Promise<void> {
  const mocha = new Mocha({
    ui: "tdd",
    color: true
  });

  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const testsRoot = path.resolve(dirname);

  return new Promise((resolve, reject) => {
    void (async () => {
      try {
        const files = await fg("**/*.test.js", { cwd: testsRoot });
        files.forEach((file) => mocha.addFile(path.resolve(testsRoot, file)));

        mocha.run((failures) => {
          if (failures > 0) {
            reject(new Error(`${failures} tests failed.`));
            return;
          }
          resolve();
        });
      } catch (error) {
        reject(error);
      }
    })();
  });
}
