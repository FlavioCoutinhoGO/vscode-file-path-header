# Change Log

All notable changes to the "file-path-header" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [1.1.0]
- Added `filePathHeader.position` setting with `header` and `footer` options.
- Implemented automatic comment relocation when switching position settings, removing the old location and inserting in the new one.
- Added `filePathHeader.headerTemplate` setting with placeholders: `{path}`, `{filename}`, `{workspaceFolder}`, `{workspaceName}`.
- Added `filePathHeader.applyMode` setting with `all` and `missingOnly` modes for automatic processing and batch updates.
- Added `Update All Relative Path Comments` command for batch update in the whole workspace with progress and cancellation.
- Added test framework in `/test` using `@vscode/test-electron` + Mocha.
- Added VS Code Marketplace URL in extension documentation.

## [1.0.1]
- Fixed extension entry point to use `dist/extension.cjs` for correct runtime activation.
- Added extension metadata localization with `package.nls.json` and `package.nls.pt-br.json` (command and settings texts now follow VS Code UI language).
- Improved runtime language fallback in `src/extension.ts` so Portuguese variants (for example, `pt`) use PT-BR messages.

## [1.0.0]
- Initial release
