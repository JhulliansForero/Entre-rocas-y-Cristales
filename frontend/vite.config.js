import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const api  = process.env.API_URL || 'http://localhost:8000'
const demo = Boolean(process.env.VITE_DEMO)

export default defineConfig({
  plugins: [react()],
  // La vista previa se publica en cualquier carpeta: rutas relativas
  base: demo ? './' : '/',
  build: { outDir: demo ? 'dist-demo' : 'dist' },
  resolve: {
    alias: {
      '#demo': fileURLToPath(new URL(demo ? './src/demo/adapter.js' : './src/demo/stub.js', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // Proxy para correr el frontend fuera de Docker en desarrollo
    proxy: {
      '/api':   { target: api, changeOrigin: true },
      '/media': { target: api, changeOrigin: true },
    },
  },
})
