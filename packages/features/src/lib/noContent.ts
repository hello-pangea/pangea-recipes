import { z } from 'zod';
import '../contracts/zod-registry.ts';

// Transitional: migrated contracts declare `204: z.void()` instead.
export const noContent = z.null().meta({
  description: 'No content',
});
