import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const projectRoot = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: resolve(projectRoot, 'core/tests/browser'),
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 4173,
    strictPort: true,
  },
})
