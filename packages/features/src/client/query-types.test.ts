import { QueryClient } from '@tanstack/react-query';
import { expectTypeOf, test } from 'vitest';
import { getSignedInUserQueryOptions } from '../users/client/get-signed-in-user.ts';
import { updateUserMutationOptions } from '../users/client/update-user.ts';
import type { User } from '../users/contracts/user.ts';

test('query options retain the response type for imperative cache access', () => {
  const client = new QueryClient();
  const key = getSignedInUserQueryOptions().queryKey;
  expectTypeOf(client.getQueryData(key)).toEqualTypeOf<User | null | undefined>();
  // @ts-expect-error A tagged user key cannot accept another feature's payload.
  client.setQueryData(key, { recipes: [] });
  client.clear();
});

test('mutation factories infer their variables without caller generics', () => {
  const options = updateUserMutationOptions(new QueryClient());
  expectTypeOf(options.mutationFn).parameter(0).toHaveProperty('body');
  type Variables = Parameters<NonNullable<typeof options.mutationFn>>[0];
  // @ts-expect-error A preference write cannot accept an invalid preference value.
  const invalid: Variables = { params: { id: 'x' }, body: { themePreference: 'sepia' } };
  expectTypeOf(invalid).toHaveProperty('body');
});
