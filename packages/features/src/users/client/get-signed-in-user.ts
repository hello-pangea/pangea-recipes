import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { getSignedInUserContract } from '../contracts/get-signed-in-user.ts';
import { userKeys } from './query-keys.ts';

const getSignedInUser = makeRequest(getSignedInUserContract, {
  select: (res) => res.user,
});

export function getSignedInUserQueryOptions() {
  return queryOptions({
    queryKey: userKeys.current,
    queryFn: ({ signal }) => getSignedInUser({ ky: { signal } }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
