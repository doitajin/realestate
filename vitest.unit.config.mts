import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

// Isolated regression tests must mock Payload and external services.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: [
      'tests/unit/**/*.test.ts',
      'tests/int/schemas.int.spec.ts',
      'tests/int/validation.int.spec.ts',
      'tests/int/storageProviders.int.spec.ts',
      'tests/int/themeValidation.int.spec.ts',
      'tests/int/notification-templates.int.spec.ts',
    ],
    setupFiles: [],
    passWithNoTests: true,
    fileParallelism: false,
  },
})
