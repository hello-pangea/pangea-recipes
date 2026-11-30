import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { startOfToday } from 'date-fns';
import { config } from '#/config/config.ts';
import { createUnconfiguredProvider } from '#/lib/unconfigured-provider.ts';

interface StorageSettings {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBucketName: string;
  publicBucketDomain: string;
  privateBucketName: string;
}

function readStorageSettings(): StorageSettings | undefined {
  const {
    CLOUDFLARE_ACCOUNT_ID,
    CLOUDFLARE_R2_ACCESS_KEY_ID,
    CLOUDFLARE_R2_SECRET_ACCESS_KEY,
    PUBLIC_BUCKET_NAME,
    PUBLIC_BUCKET_DOMAIN,
    PRIVATE_BUCKET_NAME,
  } = config;

  if (
    !CLOUDFLARE_ACCOUNT_ID ||
    !CLOUDFLARE_R2_ACCESS_KEY_ID ||
    !CLOUDFLARE_R2_SECRET_ACCESS_KEY ||
    !PUBLIC_BUCKET_NAME ||
    !PUBLIC_BUCKET_DOMAIN ||
    !PRIVATE_BUCKET_NAME
  ) {
    return undefined;
  }

  return {
    accountId: CLOUDFLARE_ACCOUNT_ID,
    accessKeyId: CLOUDFLARE_R2_ACCESS_KEY_ID,
    secretAccessKey: CLOUDFLARE_R2_SECRET_ACCESS_KEY,
    publicBucketName: PUBLIC_BUCKET_NAME,
    publicBucketDomain: PUBLIC_BUCKET_DOMAIN,
    privateBucketName: PRIVATE_BUCKET_NAME,
  };
}

const storageEnvHint = 'the CLOUDFLARE_* and *_BUCKET_* variables';

const storageSettings = readStorageSettings();

const settings =
  storageSettings ?? createUnconfiguredProvider('Image storage (Cloudflare R2)', storageEnvHint);

export const s3Client = storageSettings
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey,
      },
    })
  : createUnconfiguredProvider('Image storage (Cloudflare R2)', storageEnvHint);

export function uploadFile(data: {
  key: string;
  buffer: Buffer;
  mimeType: string;
  public?: boolean;
}) {
  const uploadParams: PutObjectCommandInput = {
    Bucket: data.public ? settings.publicBucketName : settings.privateBucketName,
    Key: data.key,
    Body: data.buffer,
    ContentType: data.mimeType,
  };

  const uploadCommand = new PutObjectCommand(uploadParams);

  return s3Client.send(uploadCommand);
}

export async function getFileUrl(data: { key: string; public: boolean }) {
  if (data.public) {
    return `https://${settings.publicBucketDomain}/${data.key}`;
  }

  const twoDays = 2 * 24 * 60 * 60; // 2 days in seconds

  return getSignedUrl(
    s3Client,
    new GetObjectCommand({
      Bucket: settings.privateBucketName,
      Key: data.key,
    }),
    { expiresIn: twoDays, signingDate: startOfToday() },
  );
}

export const storage = { uploadFile, getFileUrl };

export type Storage = typeof storage;
