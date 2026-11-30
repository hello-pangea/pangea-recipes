import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const sourceRoot = import.meta.dirname;
const forbiddenPackages = new Set([
  '@repo/ui',
  '@tanstack/query-core',
  '@tanstack/react-query',
  'ky',
  'react',
  'react-dom',
]);
const moduleSpecifierPattern = /(?:from\s+|import\s*(?:\(\s*)?)(['"])([^'"]+)\1/g;

function contractFiles() {
  return fs
    .readdirSync(sourceRoot, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.ts') &&
        !entry.name.endsWith('.test.ts') &&
        entry.parentPath.split(path.sep).includes('contracts'),
    )
    .map((entry) => path.join(entry.parentPath, entry.name));
}

function importsFrom(file: string) {
  return [...fs.readFileSync(file, 'utf8').matchAll(moduleSpecifierPattern)].flatMap((match) =>
    match[2] ? [match[2]] : [],
  );
}

function resolveRelativeImport(importer: string, specifier: string) {
  const resolved = path.resolve(path.dirname(importer), specifier);
  return fs.existsSync(resolved) ? resolved : undefined;
}

describe('contract runtime boundary', () => {
  test('keeps every contract module and its transitive imports framework-free', () => {
    const pending = contractFiles();
    const visited = new Set<string>();
    const violations: string[] = [];

    while (pending.length > 0) {
      const file = pending.pop();
      if (!file || visited.has(file)) continue;
      visited.add(file);

      if (file.split(path.sep).includes('client')) {
        violations.push(`${path.relative(sourceRoot, file)} resolves through a client directory`);
        continue;
      }

      for (const specifier of importsFrom(file)) {
        const packageName = specifier.startsWith('@')
          ? specifier.split('/').slice(0, 2).join('/')
          : (specifier.split('/')[0] ?? specifier);
        if (forbiddenPackages.has(packageName) || specifier.includes('/client')) {
          violations.push(`${path.relative(sourceRoot, file)} imports ${specifier}`);
        }
        if (specifier.startsWith('.')) {
          const resolved = resolveRelativeImport(file, specifier);
          if (resolved) pending.push(resolved);
        }
      }
    }

    expect(violations).toStrictEqual([]);
  });
});
