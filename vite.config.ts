import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { liveReloadSocketPlugin } from './vite-plugin-live-reload-socket'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), liveReloadSocketPlugin()],
  // Base path: no Vercel use VITE_BASE_PATH=/ ; no outro host use /portalsolalunos/ (ou deixe no .env)
  base: process.env.VITE_BASE_PATH || '/portalsolalunos/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    strictPort: false,
    /** Evita abrir só “localhost” na porta errada — o app usa base /portalsolalunos/ */
    open: '/portalsolalunos/',
    // HMR: configuração explícita para evitar erro "WebSocket connection to ws://localhost:8881/ failed"
    // (porta incorreta pode vir de cache ou extensão; forçar host correto)
    hmr: {
      host: 'localhost',
      protocol: 'ws',
    },
  },
})
