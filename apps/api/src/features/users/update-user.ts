import type { UpdateUserBody } from '@repo/features/users/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { userPublicSelect } from './user-projection.ts';

export function updateUser(
  { database }: Pick<AppServices, 'database'>,
  { updates, userId }: { updates: UpdateUserBody; userId: string },
) {
  return database.user.update({
    where: { id: userId },
    data: {
      ...(updates.name !== undefined && { name: updates.name }),
      ...(updates.themePreference !== undefined && { themePreference: updates.themePreference }),
      ...(updates.unitsPreference !== undefined && { unitsPreference: updates.unitsPreference }),
      ...(updates.accentColor !== undefined && { accentColor: updates.accentColor }),
    },
    select: userPublicSelect,
  });
}
