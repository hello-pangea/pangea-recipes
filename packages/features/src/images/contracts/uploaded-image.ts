import { z } from 'zod';

/**
 * Uploads are multipart form posts (the web app uses Uppy), so only the response
 * is shared; the API declares the multipart body itself.
 */
export const uploadedImageSchema = z.object({
  imageId: z.uuidv4(),
  imageUrl: z.string(),
});

export type UploadedImage = z.infer<typeof uploadedImageSchema>;
