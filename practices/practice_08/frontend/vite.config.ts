import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const n8nBase = (env.N8N_WEBHOOK_BASE || '').replace(/\/+$/, '');

  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: n8nBase
        ? {
            '/api/issues': {
              target: n8nBase,
              changeOrigin: true,
              rewrite: () => '/triage-issues',
            },
            '/api/triage': {
              target: n8nBase,
              changeOrigin: true,
              rewrite: () => '/triage-submit',
            },
          }
        : undefined,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      css: false,
    },
  };
});
