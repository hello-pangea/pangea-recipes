import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { testWorker } from './server.ts';

beforeAll(async () => {
  await testWorker.start({ onUnhandledFrame: 'error', quiet: true });
});

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation((...messages: unknown[]) => {
    throw new Error(`Unexpected console.error: ${messages.map(String).join(' ')}`);
  });
});

afterEach(() => {
  testWorker.resetHandlers();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterAll(async () => {
  await testWorker.stop();
});
