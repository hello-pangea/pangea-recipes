import { prisma } from '@repo/database';
import { developmentPersonas, developmentSeedPassword } from '@repo/features/dev';
import { seedDevelopmentScenario } from '#/seed/development-scenario.ts';
import { assertLocalDevelopmentDatabase } from '#/seed/local-database-guard.ts';
import { truncateAllTables } from '#/seed/truncate-database.ts';

assertLocalDevelopmentDatabase(process.env.PG_DATABASE_URL, process.env.NODE_ENV);

const startedAt = performance.now();

try {
  await truncateAllTables(prisma);
  const { recipeCount } = await seedDevelopmentScenario(prisma);

  const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `Seeded ${Object.keys(developmentPersonas).length} users, 2 recipe books, and ${recipeCount} recipes in ${seconds}s.\n`,
  );
  console.table(
    Object.values(developmentPersonas).map(({ email, name, summary }) => ({
      name,
      email,
      role: summary,
    })),
  );
  console.log(`\nPassword for every user: ${developmentSeedPassword}`);
  console.log('Sign in at http://localhost:3000/sign-in');
} finally {
  await prisma.$disconnect();
}
