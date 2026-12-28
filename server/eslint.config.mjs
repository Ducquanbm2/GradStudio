import js from '@eslint/js';
import globals from 'globals';

const noDirectProcessEnvRule = [
  'error',
  {
    selector: "MemberExpression[object.name='process'][property.name='env']",
    message:
      'Do not read process.env directly outside src/config/env.js (PA#4 S2). Import config from src/config/env.js instead.',
  },
];

export default [
  {
    ignores: ['node_modules/**', 'uploads/**'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'test/**/*.js', '*.config.{js,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-restricted-syntax': noDirectProcessEnvRule,
    },
  },
  {
    files: ['src/config/env.js'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  {
    // Test helpers may pass/read DATABASE_URL or env overrides when spawning CLI workers
    files: ['test/**/*.js'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
];
