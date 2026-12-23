import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      include: ['src/core/**', 'src/services/**', 'scripts/lib/**'],
      thresholds: { 'src/core/**': { lines: 80, functions: 80, branches: 80, statements: 80 } },
    },
  },
})
