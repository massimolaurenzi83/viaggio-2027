import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{ts,mjs}', 'tests/**/*.test.ts', 'server-hp/**/*.test.ts'],
    // I database in memoria (PGlite) con tutte le migrazioni impiegano qualche secondo a partire.
    hookTimeout: 30_000,
    testTimeout: 15_000,
  },
})
