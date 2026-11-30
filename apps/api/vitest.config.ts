import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['src/**/*.integration.test.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.integration.test.ts',
        'src/test/**',
        'src/index.ts',
        'src/instrument.ts',
        'src/scripts/**',
      ],
      reporter: ['text', 'json-summary', 'lcov', 'html'],
      reportOnFailure: true,
    },
  },
});
