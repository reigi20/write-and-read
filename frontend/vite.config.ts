import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// In development the browser talks to Vite, which forwards /api to the backend.
// Inside docker compose the target is http://backend:4000 (VITE_PROXY_TARGET).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    watch: process.env.CHOKIDAR_USEPOLLING ? { usePolling: true } : undefined,
    proxy: {
      '/api': { target: process.env.VITE_PROXY_TARGET || 'http://localhost:4000', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    globals: true,
  },
});
