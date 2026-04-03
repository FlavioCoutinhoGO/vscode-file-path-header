import * as assert from "node:assert";
import { buildHeaderContentFromTemplate } from "../../src/headerContent.js";

suite("headerTemplate unit tests", () => {
  test("replaces all supported placeholders", () => {
    const content = buildHeaderContentFromTemplate(
      "{directory} | {filename} | {path} | {workspaceFolder} | {workspaceName}",
      {
        relativePath: "src/feature/a.ts",
        fileName: "a.ts",
        workspaceFolderPath: "C:/repo",
        workspaceName: "repo",
        directory: "src/feature"
      }
    );

    assert.strictEqual(content, "src/feature | a.ts | src/feature/a.ts | C:/repo | repo");
  });

  test("keeps unknown placeholders untouched", () => {
    const content = buildHeaderContentFromTemplate("{path} {unknown}", {
      relativePath: "src/x.ts",
      fileName: "x.ts",
      workspaceFolderPath: "C:/repo",
      workspaceName: "repo",
      directory: "src"
    });

    assert.strictEqual(content, "src/x.ts {unknown}");
  });
});
