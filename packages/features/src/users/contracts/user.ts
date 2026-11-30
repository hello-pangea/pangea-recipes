import { z } from 'zod';

export const userSchema = z
  .object({
    id: z.uuid(),

    createdAt: z.coerce.date(),

    name: z.string(),

    email: z.string(),
    emailVerified: z.boolean(),

    image: z.string().nullable(),

    role: z.enum(['admin', 'user']),

    themePreference: z.enum(['light', 'dark', 'system']),

    unitsPreference: z.enum(['imperial', 'metric']),

    accentColor: z.enum([
      'red',
      'orange',
      'amber',
      'yellow',
      'lime',
      'green',
      'emerald',
      'teal',
      'cyan',
      'sky',
      'blue',
      'indigo',
      'violet',
      'purple',
      'fuchsia',
      'pink',
      'rose',
    ]),
  })
  .meta({
    id: 'User',
  });

export type User = z.infer<typeof userSchema>;
