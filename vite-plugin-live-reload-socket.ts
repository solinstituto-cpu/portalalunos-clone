/**
 * Plugin para evitar erro "WebSocket connection to ws://localhost:8881/ failed".
 * Extensões do Cursor/VS Code (ex: Live Preview) injetam script que tenta conectar
 * em ws://localhost:8881/. Este plugin inicia um servidor WebSocket nessa porta
 * durante o dev, aceitando conexões e silenciando o erro.
 */
import type { Plugin } from 'vite';

const LIVE_RELOAD_PORT = 8881;

export function liveReloadSocketPlugin(): Plugin {
  let wsServer: InstanceType<typeof import('ws').WebSocketServer> | null = null;

  return {
    name: 'live-reload-socket',
    apply: 'serve',
    configureServer({ httpServer }) {
      if (wsServer) return;
      import('ws').then(({ WebSocketServer }) => {
        if (wsServer) return;
        const server = new WebSocketServer({ port: LIVE_RELOAD_PORT });
        server.on('error', (err: NodeJS.ErrnoException) => {
          if (err.code === 'EADDRINUSE') return; // Porta em uso - ok
          console.error('[vite] Live reload socket error:', err);
        });
        server.on('connection', (ws) => {
          ws.on('message', () => {});
        });
        wsServer = server;
        console.log(`[vite] Live reload socket ouvindo em ws://localhost:${LIVE_RELOAD_PORT}/`);
        httpServer?.on('close', () => {
          wsServer?.close();
          wsServer = null;
        });
      }).catch(() => {});
    },
  };
}
