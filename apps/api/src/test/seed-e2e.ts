await import('./integration-environment.ts');

const [{ prisma }, { seedDevelopmentScenario }, { truncateAllTables }] = await Promise.all([
  import('@repo/database'),
  import('../seed/development-scenario.ts'),
  import('../seed/truncate-database.ts'),
]);

// End-to-end tests run against the same personas as local development.
try {
  await truncateAllTables(prisma);
  await seedDevelopmentScenario(prisma);
} finally {
  await prisma.$disconnect();
}
