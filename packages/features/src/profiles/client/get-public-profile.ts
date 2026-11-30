import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { getPublicProfileContract } from '../contracts/get-public-profile.ts';
import { profileKeys } from './query-keys.ts';

const getPublicProfile = makeRequest(getPublicProfileContract, {
  select: (res) => res.profile,
});

export function getPublicProfileQueryOptions(profileId: string) {
  return queryOptions({
    queryKey: profileKeys.detail(profileId),
    queryFn: ({ signal }) => getPublicProfile({ params: { id: profileId }, ky: { signal } }),
  });
}
