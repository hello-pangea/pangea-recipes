import { prisma } from '@repo/database';
import { config } from '#/config/config.ts';
import { createAuth, type Auth } from '#/features/auth/better-auth.ts';
import { claimRecipeBookInvites } from '#/features/users/userUtils.ts';
import { browserService } from '#/integrations/browser.ts';
import { emailSender, type EmailSender } from '#/integrations/email.ts';
import { openAi } from '#/integrations/open-ai.ts';
import { storage, type Storage } from '#/integrations/storage.ts';

export interface AppServices {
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
  auth: createAuth({
    config,
    database: prisma,
    emailSender,
    onUserCreated: (user) => claimRecipeBookInvites(user),
  }),
  browser: browserService,
  clock: { now: () => new Date() },
  database: prisma,
  emailSender,
  openAi,
  storage,
};
