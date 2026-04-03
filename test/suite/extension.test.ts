import * as assert from "node:assert";
import * as vscode from "vscode";

suite("Extension Test Suite", () => {
  test("Extension should be present", async () => {
    const extension = vscode.extensions.getExtension("FlavioCoutinhoGO.file-path-header");
    assert.ok(extension);
  });

  test("Extension should activate", async () => {
    const extension = vscode.extensions.getExtension("FlavioCoutinhoGO.file-path-header");
    assert.ok(extension);

    await extension!.activate();
    assert.strictEqual(extension!.isActive, true);
  });
});
