import type { AppServices } from '#/server/app-services.ts';
import { publicProfileSelect } from './profile-projection.ts';

export function findPublicProfile(
  { database }: Pick<AppServices, 'database'>,
  { userId }: { userId: string },
) {
  return database.user.findUnique({ where: { id: userId }, select: publicProfileSelect });
}
