// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
    },
  },
  {
    files: ['src/app/features/forge/**/*.ts'],
    ignores: ['src/app/features/forge/index.ts', 'src/app/features/forge/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@features/tournament', '@features/tournament/*', '@features/overlay', '@features/overlay/*'],
      }],
    },
  },
  {
    files: ['src/app/features/tournament/**/*.ts'],
    ignores: ['src/app/features/tournament/index.ts', 'src/app/features/tournament/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@features/forge', '@features/forge/*', '@features/overlay', '@features/overlay/*'],
      }],
    },
  },
  {
    files: ['src/app/features/overlay/**/*.ts'],
    ignores: ['src/app/features/overlay/index.ts', 'src/app/features/overlay/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@features/forge', '@features/forge/*', '@features/tournament', '@features/tournament/*'],
      }],
    },
  },
  {
    files: ['src/app/features/forge/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@angular/*', '@core/*', '@pages/*', '@shared/*', 'three', '@features/tournament', '@features/tournament/*', '@features/overlay', '@features/overlay/*'],
      }],
    },
  },
  {
    files: ['src/app/features/tournament/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@angular/*', '@core/*', '@pages/*', '@shared/*', 'three', '@features/forge', '@features/forge/*', '@features/overlay', '@features/overlay/*'],
      }],
    },
  },
  {
    files: ['src/app/features/overlay/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@angular/*', '@core/*', '@pages/*', '@shared/*', 'three', '@features/forge', '@features/forge/*', '@features/tournament', '@features/tournament/*'],
      }],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
