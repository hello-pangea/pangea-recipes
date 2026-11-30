import { Prisma } from '@repo/database';

/** A unique constraint rejected the write (P2002). */
export function isUniqueConstraintViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
