// src\headerContent.ts
export interface HeaderTemplateContext {
  relativePath: string;
  fileName: string;
  workspaceFolderPath: string;
  workspaceName: string;
  directory: string;
}

export function buildHeaderContentFromTemplate(
  template: string,
  context: HeaderTemplateContext
): string {
  return template
    .replaceAll("{path}", context.relativePath)
    .replaceAll("{filename}", context.fileName)
    .replaceAll("{workspaceFolder}", context.workspaceFolderPath)
    .replaceAll("{workspaceName}", context.workspaceName)
    .replaceAll("{directory}", context.directory);
}
