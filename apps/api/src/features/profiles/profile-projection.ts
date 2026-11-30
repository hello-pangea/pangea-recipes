import type { Prisma } from '@repo/database';

export const publicProfileSelect = {
  id: true,
  name: true,
  image: true,
} as const satisfies Prisma.UserSelect;

export type PublicProfileRow = Prisma.UserGetPayload<{ select: typeof publicProfileSelect }>;

/** The only user fields anyone may read about another person. */
export function serializePublicProfile(user: PublicProfileRow) {
  return {
    id: user.id,
    name: user.name,
    image: user.image,
  };
}
