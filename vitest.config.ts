import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['src/test-setup.ts'],
    pool: 'threads',
    maxWorkers: 2,
    fileParallelism: false,
  },
});
