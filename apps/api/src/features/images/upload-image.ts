import { randomUUID } from 'node:crypto';
import type { MultipartFile } from '@fastify/multipart';
import sharp from 'sharp';
import type { AppServices } from '#/server/app-services.ts';

async function readImage(file: MultipartFile) {
  const buffer = await file.toBuffer();

  try {
    const image = sharp(buffer).rotate();
    // Decoding the metadata rejects files that are not images before anything is stored.
    await image.metadata();
    return { rotated: await image.toBuffer(), image };
  } catch {
    return undefined;
  }
}

/** Stores the upright original and an 800px JPEG; recipes display the JPEG. */
export async function uploadImage(
  { database, storage }: Pick<AppServices, 'database' | 'storage'>,
  { file, userId }: { file: MultipartFile; userId: string },
) {
  const decoded = await readImage(file);
  if (!decoded) return { kind: 'unreadable' } as const;

  const originalKey = `images/original/${randomUUID()}`;
  await storage.uploadFile({
    buffer: decoded.rotated,
    key: originalKey,
    mimeType: file.mimetype,
    public: true,
  });

  const resized = await decoded.image
    .resize({ width: 800, withoutEnlargement: true })
    .jpeg()
    .toBuffer();
  const key = `images/transformed/${randomUUID()}`;
  await storage.uploadFile({ buffer: resized, key, mimeType: 'image/jpeg', public: true });

  const image = await database.image.create({
    data: { key, originalKey, public: true, userId },
    select: { id: true },
  });

  return {
    kind: 'uploaded',
    imageId: image.id,
    imageUrl: await storage.getFileUrl({ key, public: true }),
  } as const;
}

/** Food icons are stored exactly as uploaded. */
export async function uploadFoodIcon(
  { database, storage }: Pick<AppServices, 'database' | 'storage'>,
  { file, userId }: { file: MultipartFile; userId: string },
) {
  const key = `food-icons/${randomUUID()}`;
  await storage.uploadFile({
    buffer: await file.toBuffer(),
    key,
    mimeType: file.mimetype,
    public: true,
  });

  const image = await database.image.create({
    data: { key, public: true, userId },
    select: { id: true },
  });

  return { imageId: image.id, imageUrl: await storage.getFileUrl({ key, public: true }) };
}
