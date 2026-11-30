import type { User } from '@repo/features/users/contracts';
import { type Env } from './src/config/config.js';
import { type AppServices } from './src/server/app-services.js';

declare global {
  namespace NodeJS {
    // oxlint-disable-next-line typescript/no-empty-object-type
    interface ProcessEnv extends Partial<Record<keyof Env, string>> {}
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    services: AppServices;
  }

  interface FastifyRequest {
    session?: {
      userId: string;
      accessRole: User['accessRole'];
    } | null;
  }
}
