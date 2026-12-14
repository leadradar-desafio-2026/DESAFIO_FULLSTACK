import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // API_PROXY (en client/.env, sin VITE_: no llega al navegador) dice a qué back mandar /api en local.
  // Por defecto el back local; para usar el de Render: API_PROXY=https://leadradar-api-s0z3.onrender.com
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.API_PROXY || 'http://localhost:3000';

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': { target, changeOrigin: true },
      },
    },
  };
});
