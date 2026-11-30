import { z } from 'zod';

// Vite HMR re-evaluates schema modules, and Zod throws when a schema registers an
// id (`.meta({ id })`) that the global registry already holds. Re-registering
// replaces the previous schema instead.
// https://github.com/colinhacks/zod/issues/4145#issuecomment-2982870033

// oxlint-disable-next-line typescript/unbound-method
const originalAdd = z.globalRegistry.add;

z.globalRegistry.add = (
  schema: Parameters<typeof originalAdd>[0],
  meta: Parameters<typeof originalAdd>[1],
) => {
  if (!meta.id) {
    return originalAdd.call(z.globalRegistry, schema, meta);
  }
  // Zod doesn't expose a public API for looking up schemas by ID
  // oxlint-disable-next-line eslint/no-underscore-dangle
  const idMap = z.globalRegistry._idmap;
  const existingSchema = idMap.get(meta.id);
  if (existingSchema) {
    z.globalRegistry.remove(existingSchema);
    idMap.delete(meta.id);
  }
  return originalAdd.call(z.globalRegistry, schema, meta);
};
