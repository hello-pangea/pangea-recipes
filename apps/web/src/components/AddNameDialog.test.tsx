import { getSignedInUserQueryOptions } from '@repo/features/users/client';
import { type User } from '@repo/features/users/contracts';
import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { renderWithProviders } from '#/test/render';
import { testApiUrl, testWorker } from '#/test/server';
import { AddNameDialog } from './AddNameDialog';

const userId = '7d0f6c1e-3f7a-4b1e-9a51-6c2f0b8e4d21';

vi.mock('#/features/auth/useSignedInUserId', () => ({
  useSignedInUserId: () => userId,
}));

const signedInUser: User = {
  id: userId,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  name: '',
  email: 'avery@example.com',
  emailVerified: true,
  image: null,
  accessRole: 'user',
  themePreference: 'system',
  unitsPreference: 'imperial',
  accentColor: 'indigo',
};

async function submitName(name: string) {
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  await page.getByRole('button', { name: 'Save' }).click();
}

test('saves the name and closes the dialog', async () => {
  const requestBodies: unknown[] = [];
  testWorker.use(
    http.patch(`${testApiUrl}/users/${userId}`, async ({ request }) => {
      requestBodies.push(await request.json());
      return HttpResponse.json({ user: { ...signedInUser, name: 'Avery' } });
    }),
  );
  const onClose = vi.fn<(addedName: boolean) => void>();

  await renderWithProviders(<AddNameDialog open onClose={onClose} />);
  await submitName('Avery');

  await expect.poll(() => onClose.mock.calls).toStrictEqual([[true]]);
  expect(requestBodies).toStrictEqual([{ name: 'Avery' }]);
});

test('caches the saved user for every signed-in-user reader', async () => {
  testWorker.use(
    http.patch(`${testApiUrl}/users/${userId}`, () =>
      HttpResponse.json({ user: { ...signedInUser, name: 'Avery' } }),
    ),
  );
  const onClose = vi.fn<(addedName: boolean) => void>();
  const { queryClient } = await renderWithProviders(<AddNameDialog open onClose={onClose} />);
  queryClient.setQueryData(getSignedInUserQueryOptions().queryKey, signedInUser);

  await submitName('Avery');

  await expect.poll(() => onClose.mock.calls).toStrictEqual([[true]]);
  expect(queryClient.getQueryData(getSignedInUserQueryOptions().queryKey)).toStrictEqual({
    ...signedInUser,
    name: 'Avery',
  });
});

test('keeps the dialog open when saving fails', async () => {
  testWorker.use(
    http.patch(`${testApiUrl}/users/${userId}`, () =>
      HttpResponse.json(
        { code: 'INTERNAL_ERROR', message: 'Internal server error', requestId: 'req-1' },
        { status: 500 },
      ),
    ),
  );
  const onClose = vi.fn<(addedName: boolean) => void>();

  await renderWithProviders(<AddNameDialog open onClose={onClose} />);
  await submitName('Avery');

  await expect.element(page.getByRole('button', { name: 'Save' })).toBeEnabled();
  expect(onClose).not.toHaveBeenCalled();
});
