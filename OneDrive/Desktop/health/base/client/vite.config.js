import { mkdirSync, copyFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const path = (p) => fileURLToPath(new URL(p, import.meta.url))
// Tesseract requests fixed filenames. Keep language packs local in development and builds.
const resolve = createRequire(import.meta.url).resolve
mkdirSync(path('./public/ocr'), { recursive: true })
for (const lang of ['eng', 'hin']) {
  const source = resolve(
    '@tesseract.js-data/' + lang + '/4.0.0_best_int/' + lang + '.traineddata.gz',
  )
  copyFileSync(source, path('./public/ocr/' + lang + '.traineddata.gz'))
}
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ['tesseract.js', 'pdfjs-dist'] },
  envDir: path('../../'),
  resolve: { alias: { '@base': path('./') }, dedupe: ['react', 'react-dom', 'react-router-dom'] },
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [path('../../')] },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        configure(proxy) {
          proxy.on('error', (_error, _request, res) => {
            if (!res?.writeHead || res.headersSent || res.writableEnded) return
            res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
            res.end(
              JSON.stringify({
                ok: false,
                error: {
                  code: 'API_UNAVAILABLE',
                  message: 'CareNav is temporarily unavailable. Try again shortly.',
                },
              }),
            )
          })
        },
      },
    },
  },
})
