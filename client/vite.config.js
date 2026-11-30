import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// One .env at the repo root is shared by client, server and docker compose.
const envDir = '..';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '');
  const apiTarget = env.VITE_DEV_API_TARGET || `http://localhost:${env.PORT || 4000}`;

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      host: true,
      // Same-origin /api in dev, matching how nginx serves it in Docker, so no CORS setup.
      proxy: { '/api': apiTarget },
    },
  };
});
