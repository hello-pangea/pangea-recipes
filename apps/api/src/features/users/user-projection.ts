import type { Prisma } from '@repo/database';

export const userPublicSelect = {
  id: true,
  createdAt: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
  accessRole: true,
  themePreference: true,
  unitsPreference: true,
  accentColor: true,
} as const satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof userPublicSelect }>;

export function serializeUser(user: PublicUser) {
  return {
    id: user.id,
    createdAt: user.createdAt,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image,
    accessRole: user.accessRole,
    themePreference: user.themePreference,
    unitsPreference: user.unitsPreference,
    accentColor: user.accentColor,
  };
}
