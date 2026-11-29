import { expect, test } from 'vitest';
import type { User } from '../contracts/user.ts';
import { applyPendingUserUpdates } from './use-signed-in-user.ts';

const user: User = {
  id: '7d0f6c1e-3f7a-4b1e-9a51-6c2f0b8e4d21',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  name: 'Avery',
  email: 'avery@example.com',
  emailVerified: true,
  image: null,
  accessRole: 'user',
  themePreference: 'system',
  unitsPreference: 'imperial',
  accentColor: 'indigo',
};

const params = { id: user.id };

test('returns the confirmed user when nothing is pending', () => {
  expect(applyPendingUserUpdates(user, [])).toBe(user);
});

test('applies pending updates oldest first, so the latest toggle wins', () => {
  expect(
    applyPendingUserUpdates(user, [
      { params, body: { themePreference: 'dark', accentColor: 'rose' } },
      { params, body: { themePreference: 'light' } },
    ]),
  ).toStrictEqual({ ...user, themePreference: 'light', accentColor: 'rose' });
});

test('ignores fields a pending update leaves out', () => {
  expect(applyPendingUserUpdates(user, [{ params, body: { name: undefined } }])).toStrictEqual(
    user,
  );
});
