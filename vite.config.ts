import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative URLs let the same build work at a domain root or under /renovation-tracker/.
  base: './',
  plugins: [react()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
