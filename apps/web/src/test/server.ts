import { setupWorker } from 'msw/browser';

/** The browser API origin that `@repo/features` requests default to. */
export const testApiUrl = 'http://localhost:3001';

export const testWorker = setupWorker();
