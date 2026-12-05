import { fileURLToPath } from 'node:url';

import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['worker/live/**/*.live.ts'],
    env: loadEnv(mode, process.cwd(), ''),
    testTimeout: 180_000,
    fileParallelism: false,
    sequence: { concurrent: false },
  },
}));
