import { prisma } from '@repo/database';
import { config, type Env } from '#/config/config.ts';
import { createAuth, type Auth } from '#/features/auth/better-auth.ts';
import { claimRecipeBookInvites } from '#/features/users/claim-recipe-book-invites.ts';
import { browserService } from '#/integrations/browser.ts';
import { emailSender, type EmailSender } from '#/integrations/email.ts';
import { openAi } from '#/integrations/open-ai.ts';
import { storage, type Storage } from '#/integrations/storage.ts';

export interface AppServices {
  appConfig: Env;
  auth: Auth;
  browser: typeof browserService;
  clock: { now(): Date };
  database: typeof prisma;
  emailSender: EmailSender;
  openAi: typeof openAi;
  storage: Storage;
}

/**
 * The production graph. Use cases receive it as `Pick<AppServices, ...>`, so
 * this is the only place a runtime integration singleton is read. Anything that
 * needs the whole graph is wired here rather than importing it back out of
 * `#/server/app-services.ts`, which would make the graph circular.
 */
export const productionAppServices: AppServices = {
  appConfig: config,
  auth: createAuth({
    config,
    database: prisma,
    emailSender,
    onUserCreated: (user) =>
      claimRecipeBookInvites(productionAppServices, { email: user.email, userId: user.id }),
  }),
  browser: browserService,
  clock: { now: () => new Date() },
  database: prisma,
  emailSender,
  openAi,
  storage,
};
