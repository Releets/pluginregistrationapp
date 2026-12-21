/**
 * Flat ESLint config: strict TypeScript, React hooks/refresh, Zod, import rules,
 * and layered `no-restricted-imports` to keep `@frontend` / `@backend` / `@shared` boundaries.
 */
import eslint from '@eslint/js'
import importPlugin from 'eslint-plugin-import'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import eslintPluginZod from 'eslint-plugin-zod'
import { defineConfig, globalIgnores } from 'eslint/config'
import { configs as tseslint } from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'node_modules', '*.d.ts']),
  eslint.configs.recommended,
  tseslint.strictTypeChecked,
  reactHooks.configs.flat.recommended,
  reactRefresh.configs.recommended(),
  eslintPluginZod.configs.recommended,
  importPlugin.flatConfigs.recommended,
  importPlugin.flatConfigs.react,
  importPlugin.flatConfigs.typescript,
  {
    rules: {
      '@typescript-eslint/restrict-template-expressions': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-misused-promises': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      'import/no-unresolved': 'off',
      'no-restricted-imports': 'off',
      'react-hooks/exhaustive-deps': 'off',
    },
  },
  {
    files: ['./src/frontend/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@backend/*'],
              message: 'Server-only logic cannot import client components.',
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['./src/backend/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@frontend/*'],
              message: 'Server-only logic cannot import client components.',
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['./src/shared/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@frontend/*', '@backend/*'],
              message:
                'Shared logic cannot import frontend or backend components.',
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-console': 'warn',
    },
  },
  {
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
])
