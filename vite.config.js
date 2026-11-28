import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {
  handleInterrogate,
  handleOpenAiStatus,
  handleTts,
} from './api/_openai.js';

function openAiApiPlugin() {
  return {
    name: 'openai-api-middleware',
    configureServer(server) {
      server.middlewares.use('/api/openai-status', (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        handleOpenAiStatus(req, res, env);
      });

      server.middlewares.use('/api/interrogate', async (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        await handleInterrogate(req, res, env);
      });

      server.middlewares.use('/api/tts', async (req, res) => {
        const env = loadEnv('development', process.cwd(), '');
        await handleTts(req, res, env);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), openAiApiPlugin()],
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
