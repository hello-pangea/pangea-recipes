import fastifyAuth from '@fastify/auth';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifySensible from '@fastify/sensible';
import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import type { User } from '@repo/features/users';
import { fromNodeHeaders } from 'better-auth/node';
import Fastify from 'fastify';
import { auth } from '#/features/auth/betterAuth.ts';
import { config, enablePrettyLogs } from '../config/config.ts';
import { customOpenApi } from './customOpenApi.ts';
import { routes } from './routes.ts';

export interface CreateServerOptions {
  /** Pretty request logs; on by default outside production, off in tests. */
  logger?: boolean;
}

export async function createServer({ logger = enablePrettyLogs }: CreateServerOptions = {}) {
  const fastify = Fastify({
    logger: logger
      ? {
          transport: {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          },
        }
      : false,
  });

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // -
  // Fastify plugins
  // -

  await fastify.register(cors, {
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
    origin: [
      config.WEB_APP_URL,
      config.API_URL,
      // any sub-domain (or the apex) of pangearecipes.com
      /^https?:\/\/([a-z0-9-]+\.)*pangearecipes\.com$/i,
    ],
  });

  await fastify.register(helmet);

  await fastify.register(fastifyAuth);

  await fastify.register(fastifySensible);

  await fastify.register(fastifyRateLimit, {
    global: false,
  });

  // -
  // Custom plugins
  // -

  await fastify.register(customOpenApi);

  // -
  // Decorators
  // -

  fastify.decorateRequest('session', null);

  // -
  // Hooks
  // -

  fastify.addHook('onRequest', async (request) => {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session) {
      return;
    }

    request.session = {
      userId: session.user.id,
      accessRole: session.user.accessRole as User['accessRole'],
    };
  });

  fastify.setErrorHandler((error: Error & { statusCode?: number }, _request, reply) => {
    console.error('Error:', error);

    const statusCode = error.statusCode;

    if (!statusCode || statusCode >= 500 || statusCode < 400) {
      return reply.code(500).send({
        error: 'Internal server error',
        message: 'Something went wrong',
        statusCode: 500,
      });
    } else {
      return reply.code(statusCode).send({
        error: error.name,
        message: error.message,
        statusCode: statusCode,
      });
    }
  });

  // -
  // Services
  // -

  await fastify.register(routes);

  await fastify.ready();
  fastify.swagger();

  return fastify;
}
