# Change Log

All notable changes to the "file-path-header" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [1.0.1]
- Fixed extension entry point to use `dist/extension.cjs` for correct runtime activation.
- Added extension metadata localization with `package.nls.json` and `package.nls.pt-br.json` (command and settings texts now follow VS Code UI language).
- Improved runtime language fallback in `src/extension.ts` so Portuguese variants (for example, `pt`) use PT-BR messages.

## [1.0.0]
- Initial release
