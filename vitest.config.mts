import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // The dev Postgres pool can't sustain multiple Payload instances booting
    // concurrently; run files sequentially to avoid schema-init timeouts.
    fileParallelism: false,
    // Payload boots slowly (collections + auth strategies) and create hooks
    // chain notifications — the 5s vitest default is far too tight for both.
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
})
