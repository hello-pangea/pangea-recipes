import type { FastifyInstance, InjectOptions, LightMyRequestResponse } from 'fastify';
import { createServer } from '#/server/server.ts';
import { resetTestDatabase, testPassword } from './database.ts';

export async function createTestApp({ resetDatabase = true } = {}) {
  if (resetDatabase) await resetTestDatabase();
  return createServer({ logger: false });
}

export class TestCookieJar {
  readonly #cookies = new Map<string, string>();

  capture(response: LightMyRequestResponse) {
    const setCookie = response.headers['set-cookie'];
    const values = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];

    for (const value of values) {
      const [pair] = value.split(';', 1);
      const separator = pair?.indexOf('=') ?? -1;
      if (!pair || separator < 1) continue;
      const name = pair.slice(0, separator);
      const cookieValue = pair.slice(separator + 1);
      if (cookieValue) this.#cookies.set(name, cookieValue);
      else this.#cookies.delete(name);
    }
  }

  withCookies(options: InjectOptions): InjectOptions {
    const cookie = [...this.#cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    return {
      ...options,
      headers: { ...options.headers, ...(cookie && { cookie }) },
    };
  }
}

/**
 * Signs in through Better Auth's real email/password endpoint and returns a cookie jar
 * carrying the session, so tests exercise the same session path as the browser.
 */
export async function signIn(app: FastifyInstance, email: string) {
  const jar = new TestCookieJar();
  const response = await app.inject({
    method: 'POST',
    url: '/auth/sign-in/email',
    headers: { origin: 'http://localhost:3000' },
    payload: { email, password: testPassword },
  });

  if (response.statusCode !== 200) {
    throw new Error(`Test sign-in failed with ${response.statusCode}: ${response.body}`);
  }

  jar.capture(response);
  return jar;
}
