import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const sourceRoot = import.meta.dirname;
const sharedDirectories = new Set(['client', 'contracts', 'dev', 'lib', 'common']);
const moduleSpecifierPattern = /(?:from\s+|(?<![\w'-])import\s*(?:\(\s*)?)(['"])([^'"]+)\1/g;
const featureClientSurfacePattern = /^@repo\/features\/([^/]+)\/client(?:\/|$)/;

function isTypeScriptSource(name: string) {
  return name.endsWith('.ts') || name.endsWith('.tsx');
}

function sourceFiles() {
  return fs
    .readdirSync(sourceRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && isTypeScriptSource(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

function importsFrom(file: string, runtimeOnly = false) {
  const source = fs.readFileSync(file, 'utf8');
  const inspectedSource = runtimeOnly ? source.replaceAll(/import type[\s\S]*?;/g, '') : source;
  return [...inspectedSource.matchAll(moduleSpecifierPattern)].flatMap((match) =>
    match[2] ? [match[2]] : [],
  );
}

function segmentsWithin(file: string) {
  return path.relative(sourceRoot, file).split(path.sep);
}

/** The owning feature of a module, or undefined for the shared surfaces. */
function featureOf(file: string) {
  const [first] = segmentsWithin(file);
  return first !== undefined && !sharedDirectories.has(first) ? first : undefined;
}

function isClientModule(file: string) {
  return segmentsWithin(file).slice(1).includes('client');
}

describe('client cross-feature boundary', () => {
  test('keeps every query-keys module a runtime leaf', () => {
    const offenders = sourceFiles()
      .filter((file) => path.basename(file) === 'query-keys.ts')
      .filter((file) => importsFrom(file, true).length > 0)
      .map((file) => path.relative(sourceRoot, file));

    // Cross-feature imports target these modules directly instead of the
    // feature barrel, so they are only cycle-free while they stay leaves.
    expect(offenders).toStrictEqual([]);
  });

  test("imports another feature's client only through its query keys", () => {
    const violations: string[] = [];

    for (const file of sourceFiles()) {
      if (file.endsWith('.test.ts') || file.endsWith('.test.tsx') || !isClientModule(file))
        continue;
      const importerFeature = featureOf(file);
      if (importerFeature === undefined) continue;

      for (const specifier of importsFrom(file)) {
        const featureClientSurface = featureClientSurfacePattern.exec(specifier);
        if (featureClientSurface !== null) {
          violations.push(
            `${path.relative(sourceRoot, file)} imports the client barrel ${specifier}`,
          );
          continue;
        }

        if (!specifier.startsWith('.')) continue;
        const resolved = path.resolve(path.dirname(file), specifier);
        if (!resolved.startsWith(sourceRoot + path.sep)) continue;

        const importedFeature = featureOf(resolved);
        if (importedFeature === undefined || importedFeature === importerFeature) continue;
        if (!isClientModule(resolved)) continue;
        if (path.basename(resolved) === 'query-keys.ts') continue;

        violations.push(
          `${path.relative(sourceRoot, file)} imports ${path.relative(sourceRoot, resolved)}`,
        );
      }
    }

    expect(violations).toStrictEqual([]);
  });
});
