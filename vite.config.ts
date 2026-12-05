import { fileURLToPath } from 'node:url';

import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    cloudflare({
      config: {
        name: 'patimed',
        main: './worker/index.ts',
        assets: {
          not_found_handling: 'single-page-application',
          run_worker_first: ['/api/*'],
        },
        ratelimits: [
          {
            name: 'ANALYZE_LIMITER',
            namespace_id: '4101',
            simple: { limit: 6, period: 60 },
          },
        ],
      },
    }),
  ],
});
