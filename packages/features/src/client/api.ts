import ky, { type Options } from 'ky';

const baseApi = ky.create({
  prefix: 'http://localhost:3001',
  credentials: 'include',
  retry: 0,
});

export let api = baseApi;

// `extend` appends hooks rather than replacing them, so always derive from
// `baseApi` to keep repeated calls idempotent.
export function updateApiOptions(options: Options) {
  api = baseApi.extend(options);
}
