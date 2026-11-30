# Sentry observability

The API reports unexpected failures to Sentry when `SENTRY_DSN` is set; without it (the local
default) Sentry is not initialized and nothing is sent. The web app does not use Sentry yet.

## Capture ownership

- [`instrument.ts`](../apps/api/src/instrument.ts) initializes `@sentry/node` with the Prisma
  integration before the server starts.
- [`securityErrorHandler`](../apps/api/src/server/security-error-handler.ts) owns request failures. It
  captures every 5xx except `PROVIDER_NOT_CONFIGURED`, logs it with the request id, and answers with the
  generic `INTERNAL_ERROR` envelope. Declared feature problems (4xx, and the 502 for a blocked import
  page) are expected and stay quiet.
- Quick recipe imports finish after the 202 response, so the route captures a failed import itself;
  the import row records user-facing copy, never the raw error.
- Feature code throws or returns result kinds; it does not call Sentry directly.

## Data boundary

Do not attach request bodies, recipe content, email addresses, cookies, authentication headers, or
provider payloads to events. The request id in every error envelope is the link between a user report
and the captured event.
