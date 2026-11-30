import type { prisma } from '@repo/database';
import { ResetPassword, VerifyEmail } from '@repo/email';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { openAPI } from 'better-auth/plugins';
import type { Env } from '#/config/config.ts';
import type { EmailSender } from '#/integrations/email.ts';

interface AuthDependencies {
  config: Env;
  database: typeof prisma;
  emailSender: EmailSender;
  /** Runs after Better Auth creates a user, for example to claim pending invites. */
  onUserCreated: (user: { id: string; email: string }) => Promise<void>;
}

export function createAuth({ config, database, emailSender, onUserCreated }: AuthDependencies) {
  return betterAuth({
    database: prismaAdapter(database, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
      sendResetPassword: async ({ user, url }) => {
        await emailSender.send({
          from: 'Pangea Recipes <auth@notify.pangearecipes.com>',
          to: user.email,
          subject: `Reset your password`,
          replyTo: 'hello@pangearecipes.com',
          react: ResetPassword({
            url: url,
          }),
        });
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ url, user }) => {
        await emailSender.send({
          from: 'Pangea Recipes <auth@notify.pangearecipes.com>',
          to: user.email,
          subject: `Verify your email address`,
          replyTo: 'hello@pangearecipes.com',
          react: VerifyEmail({
            url: url,
          }),
        });
      },
    },
    plugins: [openAPI()],
    basePath: '/auth',
    baseURL: config.API_URL,
    trustedOrigins: [
      config.WEB_APP_URL,
      config.API_URL,
      'https://pangearecipes.com',
      'https://www.pangearecipes.com',
      'https://next.pangearecipes.com',
      'https://api.pangearecipes.com',
    ],
    advanced: {
      crossSubDomainCookies: {
        enabled: true,
        domain: config.NODE_ENV === 'production' ? '.pangearecipes.com' : 'localhost',
      },
      defaultCookieAttributes: {
        secure: true,
        httpOnly: true,
        sameSite: 'none',
      },
      database: {
        generateId: false,
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
        // Bump when cached user fields change shape (v2: `accessRole` became `role`), so cookies
        // cached by an older deploy are reloaded from the database instead of trusted.
        version: '2',
      },
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: true,
          defaultValue: 'user',
          input: false,
        },
      },
    },
    socialProviders: {
      ...(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: config.GOOGLE_CLIENT_ID,
              clientSecret: config.GOOGLE_CLIENT_SECRET,
            },
          }
        : {}),
      ...(config.FACEBOOK_APP_ID && config.FACEBOOK_APP_SECRET
        ? {
            facebook: {
              clientId: config.FACEBOOK_APP_ID,
              clientSecret: config.FACEBOOK_APP_SECRET,
            },
          }
        : {}),
    },
    secret: config.BETTER_AUTH_SECRET,
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await onUserCreated(user);
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
