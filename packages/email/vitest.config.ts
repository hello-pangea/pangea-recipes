import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.tsx'],
      exclude: ['src/**/*.test.ts'],
      reporter: ['text', 'json-summary', 'lcov', 'html'],
      reportOnFailure: true,
    },
  },
});
