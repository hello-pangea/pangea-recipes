import multipart, { type MultipartFile } from '@fastify/multipart';
import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiResponses, sessionMutationErrorResponses } from '@repo/features/contracts';
import { imageProblems, uploadedImageSchema } from '@repo/features/images/contracts';
import { z } from 'zod';
import { verifyIsAdmin } from '#/features/auth/verify-is-admin.ts';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { uploadFoodIcon, uploadImage } from './upload-image.ts';

const routeTag = 'Images';

const multipartImageBody = z.object({
  file: z.custom<MultipartFile>().meta({ isFile: true }),
});

// oxlint-disable-next-line typescript/require-await
export const imageRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;

  void fastify.register(multipart, {
    attachFieldsToBody: true,
    limits: {
      fileSize: 10_000_000,
    },
  });

  fastify.post(
    '',
    {
      preHandler: fastify.auth([verifySession]),
      schema: {
        tags: [routeTag],
        summary: 'Upload a recipe image',
        consumes: ['multipart/form-data'],
        body: multipartImageBody,
        response: apiResponses({
          base: sessionMutationErrorResponses,
          problems: [imageProblems.imageUnreadable],
          success: { 200: uploadedImageSchema },
        }),
      },
    },
    async (request) => {
      const result = await uploadImage(services, {
        file: request.body.file,
        userId: requireUserId(request),
      });

      if (result.kind === 'unreadable') {
        throw apiProblem(imageProblems.imageUnreadable);
      }

      return { imageId: result.imageId, imageUrl: result.imageUrl };
    },
  );

  fastify.post(
    '/food-icon',
    {
      preHandler: fastify.auth([verifyIsAdmin]),
      schema: {
        tags: [routeTag],
        summary: 'Upload a canonical ingredient icon',
        consumes: ['multipart/form-data'],
        body: multipartImageBody,
        response: apiResponses({
          base: sessionMutationErrorResponses,
          success: { 200: uploadedImageSchema },
        }),
      },
    },
    async (request) =>
      uploadFoodIcon(services, { file: request.body.file, userId: requireUserId(request) }),
  );
};
