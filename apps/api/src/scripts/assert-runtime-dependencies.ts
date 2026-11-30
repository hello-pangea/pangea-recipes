import { spawnSync } from 'node:child_process';

const deniedDependencies = new Map([
  ['@tanstack/query-core', 'TanStack Query core is browser-client infrastructure'],
  ['@tanstack/react-query', 'React Query is browser-client infrastructure'],
  ['ky', 'Ky is owned by the browser request adapter'],
]);

const result = spawnSync(
  'pnpm',
  ['--filter', 'api', 'list', '--prod', '--no-optional', '--depth', 'Infinity', '--json'],
  { encoding: 'utf8' },
);

if (result.status !== 0) {
  process.stderr.write(result.stderr.length > 0 ? result.stderr : result.stdout);
  process.exit(result.status ?? 1);
}

const graph: unknown = JSON.parse(result.stdout);
const installed = new Set<string>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function visitDependencies(value: unknown) {
  if (!isRecord(value)) return;
  for (const field of ['dependencies', 'optionalDependencies']) {
    const dependencies = value[field];
    if (!isRecord(dependencies)) continue;
    for (const [name, dependency] of Object.entries(dependencies)) {
      installed.add(name);
      visitDependencies(dependency);
    }
  }
}

if (!Array.isArray(graph)) throw new TypeError('pnpm list returned an unexpected payload');
for (const project of graph) visitDependencies(project);

const violations = [...deniedDependencies]
  .filter(([name]) => installed.has(name))
  .map(([name, reason]) => `${name}: ${reason}`);

if (violations.length > 0) {
  process.stderr.write(`Forbidden API runtime dependencies found:\n${violations.join('\n')}\n`);
  process.exit(1);
}

process.stdout.write('API production dependency graph contains no browser data-client packages.\n');
