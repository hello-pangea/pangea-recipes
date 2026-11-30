import closeWithGrace from 'close-with-grace';
import { shutdownBrowser } from '#/integrations/browser.ts';
import { createServer } from '#/server/server.ts';
import { config } from './config/config.ts';

const server = await createServer();

closeWithGrace({ delay: 500 }, async function ({ err }) {
  if (err) {
    server.log.error(err);
  }

  await server.close();
  await shutdownBrowser();
});

server.listen({ port: config.PORT, host: '::' }, (err, address) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }

  console.log(`👂 Api server listening to: '${address}'`);
});

await server.ready();
