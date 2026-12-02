import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Fixed port: anonymous sign-in and saved projects are tied to this address
  server: { port: 5173, strictPort: true },
  // Two pages (Vite's multi-page app): the app, and the demo page that scripts the recorded acts.
  build: { rollupOptions: { input: { main: resolve(root, 'index.html'), demo: resolve(root, 'demo.html') } } },
})
