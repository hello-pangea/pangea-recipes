import fastifyAuth from '@fastify/auth';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifySensible from '@fastify/sensible';
import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import type { User } from '@repo/features/users/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import Fastify from 'fastify';
import { config, enablePrettyLogs } from '#/config/config.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { productionAppServices, type AppServices } from '#/server/app-services.ts';
import { customOpenApi } from '#/server/custom-open-api.ts';
import { routes } from '#/server/routes.ts';
import { securityErrorHandler } from '#/server/security-error-handler.ts';

export interface CreateServerOptions {
  /** Pretty request logs; on by default outside production, off in tests. */
  logger?: boolean;
  /** Replace integrations in tests; defaults to the production graph. */
  services?: AppServices;
}

export async function createServer({
  logger = enablePrettyLogs,
  services = productionAppServices,
}: CreateServerOptions = {}) {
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

  fastify.decorate('services', services);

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
    const session = await services.auth.api.getSession({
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

  fastify.setErrorHandler(securityErrorHandler);
  fastify.setNotFoundHandler(() => {
    throw apiProblem(apiProblems.notFound);
  });

  // -
  // Services
  // -

  await fastify.register(routes);

  await fastify.ready();
  fastify.swagger();

  return fastify;
}
