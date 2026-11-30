/**
 * Development personas created by `pnpm db:seed`. The API seed creates them and the web
 * app's development sign-in picker lists them, so both read this one definition.
 */

/** Every development persona signs in with this password. */
export const developmentSeedPassword = 'pangea-dev';

export interface DevelopmentPersona {
  name: string;
  email: string;
  summary: string;
}

export const developmentPersonas = {
  avery: {
    name: 'Avery Stone',
    email: 'avery@pangearecipes.test',
    summary: 'Owns recipes and two books, one shared',
  },
  blake: {
    name: 'Blake Rivera',
    email: 'blake@pangearecipes.test',
    summary: 'Editor of the shared book',
  },
  casey: {
    name: 'Casey Kim',
    email: 'casey@pangearecipes.test',
    summary: 'Viewer of the shared book, pending request to join another',
  },
  dana: {
    name: 'Dana Park',
    email: 'dana@pangearecipes.test',
    summary: 'Zero state: no recipes or books',
  },
} as const satisfies Record<string, DevelopmentPersona>;

export type DevelopmentPersonaKey = keyof typeof developmentPersonas;

/** Invited to the shared book without an account; signing up claims the invite. */
export const developmentInviteeEmail = 'invitee@pangearecipes.test';
