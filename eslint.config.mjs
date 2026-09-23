import next from 'eslint-config-next'
import typescriptEslint from 'typescript-eslint'
import { dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const eslintConfig = [
  ...next,
  {
    plugins: {
      '@typescript-eslint': typescriptEslint.plugin,
    },
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      // verification build dir created by WorkBuddy during the loading-boundary
      // build check; git-ignored and removed on the next clean `rm -rf .next`.
      '.next-verify/',
      'src/payload-types.ts',
      'src/payload-generated-schema.ts',
      // AI-tooling / agent-workspace folders ship their own scripts; they are
      // not part of the app and would otherwise dominate the lint output.
      '.agents/',
      '.claude/',
      '.hermes/',
      '.impeccable/',
      '.kilo/',
      '.playwright/',
      '.playwright-cli/',
      '.playwright-mcp/',
      '.scripts/',
      '.vscode/',
      '.workbuddy-ai/',
      'skills/',
    ],
  },
]

export default eslintConfig