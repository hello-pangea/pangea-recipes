import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.integration.test.ts'],
    setupFiles: ['./src/test/integration-environment.ts'],
    globalSetup: ['./src/test/integration-global-setup.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    restoreMocks: true,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/features/**/*.ts', 'src/server/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/**/*.integration.test.ts'],
      reportsDirectory: 'coverage-integration',
      reporter: ['text', 'json-summary', 'lcov', 'html'],
      reportOnFailure: true,
    },
  },
});
