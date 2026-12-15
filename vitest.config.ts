import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Le funzioni del server (Deno) importano i pacchetti con "npm:": nei test si usano quelli locali o un segnaposto.
  resolve: {
    alias: {
      'npm:@supabase/supabase-js@2': '@supabase/supabase-js',
      'npm:@simplewebauthn/server@13': fileURLToPath(new URL('./tests/segnaposto-webauthn.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{ts,mjs}', 'tests/**/*.test.ts', 'server-hp/**/*.test.ts'],
    // I database in memoria (PGlite) con tutte le migrazioni impiegano qualche secondo a partire.
    hookTimeout: 30_000,
    testTimeout: 15_000,
  },
})
