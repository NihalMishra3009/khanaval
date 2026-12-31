import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleApiRequest } from './server/api.mjs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'nearbite-api-middleware',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          handleApiRequest(req, res, next);
        });
      },
    },
  ],
});
