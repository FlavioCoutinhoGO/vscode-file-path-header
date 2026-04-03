import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import parser from '@typescript-eslint/parser';

export default [
  eslint.configs.recommended,
  {
    // Keep `npx eslint .` fast by skipping large/generated folders.
    ignores: [
      'node_modules/**',
      '.git/**',
      '.vscode-test/**',
      '.vscode/**',
      'dist/**',
      'out/**',
      'coverage/**'
    ]
  },
  {
    files: ['esbuild.js', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly'
      }
    },
    rules: {
      'no-undef': 'off'
    }
  },
  {
    ignores: ['eslint.config.js'],
    plugins: {
      '@typescript-eslint': tseslint
    },
    files: ['src/**/*.{ts,js}', 'test/**/*.{ts,js}'],
    languageOptions: {
      parser: parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        ecmaVersion: 'latest',
        sourceType: 'module',
        project: ['./tsconfig.json', './test/tsconfig.json']
      }
    },
    rules: {
      'no-undef': 'off',
      'no-console': 'warn',
      '@typescript-eslint/no-unused-vars': 'error'
    }
  }
];
