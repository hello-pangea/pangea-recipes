import type { AppServices } from '#/server/app-services.ts';
import { userPublicSelect } from './user-projection.ts';

export function findUser(
  { database }: Pick<AppServices, 'database'>,
  { userId }: { userId: string },
) {
  return database.user.findUnique({ where: { id: userId }, select: userPublicSelect });
}
