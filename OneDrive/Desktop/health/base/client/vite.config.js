import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const path = (p) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  plugins: [react()],
  envDir: path('../../'),
  resolve: { alias: { '@base': path('./') }, dedupe: ['react', 'react-dom', 'react-router-dom'] },
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [path('../../')] },
    proxy: { '/api': 'http://127.0.0.1:5000' },
  },
})
