await import('./integration-environment.ts');

const [{ createServer }, { config }, { prisma }] = await Promise.all([
  import('../server/server.ts'),
  import('../config/config.ts'),
  import('@repo/database'),
]);

const server = await createServer({ logger: false });

let isShuttingDown = false;

const shutdown = async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  try {
    await server.close();
    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Failed to shut down the E2E API cleanly', error);
    process.exit(1);
  }
};

process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());

const address = await server.listen({ port: config.PORT, host: '127.0.0.1' });
console.log(`E2E API listening at ${address}`);
