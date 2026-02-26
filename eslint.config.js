import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import parser from '@typescript-eslint/parser';

export default [
  eslint.configs.recommended,
  {
    ignores: ['eslint.config.js'], // Ignore the ESLint configuration file itself
    plugins: {
      '@typescript-eslint': tseslint
    },
    files: ['**/*.{ts,js}'],
    languageOptions: {
      parser: parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        ecmaVersion: 'latest',
        sourceType: 'module',
        project: './tsconfig.json'
      }
    },
    rules: {
      'no-undef': 'off',
      'no-console': 'warn',
      '@typescript-eslint/no-unused-vars': 'error'
    }
  }
];
