import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {
  handleInworldStatus,
  handleInworldToken,
  handleInterrogate,
} from './api/_inworld.js';

function inworldApiPlugin() {
  return {
    name: 'inworld-api-middleware',
    configureServer(server) {
      server.middlewares.use('/api/inworld-status', (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        handleInworldStatus(req, res, env);
      });

      server.middlewares.use('/api/interrogate', async (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        await handleInterrogate(req, res, env);
      });

      server.middlewares.use('/api/inworld-token', async (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        await handleInworldToken(req, res, env);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), inworldApiPlugin()],
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
