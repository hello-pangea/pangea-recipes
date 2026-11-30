import { Resend, type CreateEmailOptions } from 'resend';
import { config } from '#/config/config.ts';

export interface EmailSender {
  send(email: CreateEmailOptions): Promise<unknown>;
}

function createResendSender(apiKey: string): EmailSender {
  const resend = new Resend(apiKey);

  return {
    send: (email) => resend.emails.send(email),
  };
}

/**
 * Without a Resend key, emails are written to the API log instead of being sent, so
 * verification, password-reset, and invite links are still usable locally.
 */
const logEmailSender: EmailSender = {
  send: (email) => {
    const element: unknown = email.react;
    const props: unknown =
      typeof element === 'object' && element !== null && 'props' in element
        ? element.props
        : undefined;
    const url =
      typeof props === 'object' && props !== null && 'url' in props ? String(props.url) : undefined;

    console.info(
      [
        '📧 Email not sent (RESEND_SECRET_KEY is not set)',
        `   to: ${Array.isArray(email.to) ? email.to.join(', ') : email.to}`,
        `   subject: ${email.subject}`,
        ...(url ? [`   link: ${url}`] : []),
      ].join('\n'),
    );

    return Promise.resolve();
  },
};

export const emailSender: EmailSender = config.RESEND_SECRET_KEY
  ? createResendSender(config.RESEND_SECRET_KEY)
  : logEmailSender;
