import { describe, expect, test } from 'vitest';
import {
  canGrantRecipeBookRole,
  canReadRecipeBook,
  canRemoveRecipeBookMember,
  hasRecipeBookRole,
} from './recipe-book-roles.ts';

test.for([
  ['public', null, true],
  ['private', null, false],
  ['private', 'viewer', true],
] as const)('reads a %s book as %s: %s', ([visibility, role, expected]) => {
  expect(canReadRecipeBook({ visibility, role })).toBe(expected);
});

test.for([
  [null, 'viewer', false],
  ['viewer', 'editor', false],
  ['editor', 'editor', true],
  ['owner', 'editor', true],
  ['editor', 'owner', false],
] as const)('%s meets %s: %s', ([role, minimum, expected]) => {
  expect(hasRecipeBookRole(role, minimum)).toBe(expected);
});

describe('canGrantRecipeBookRole', () => {
  test.for([
    ['viewer', 'viewer', false],
    ['editor', 'viewer', true],
    ['editor', 'editor', true],
    ['editor', 'owner', false],
    ['owner', 'owner', true],
  ] as const)('%s granting %s: %s', ([granter, granted, expected]) => {
    expect(canGrantRecipeBookRole(granter, granted)).toBe(expected);
  });
});

describe('canRemoveRecipeBookMember', () => {
  test('lets anyone leave', () => {
    expect(
      canRemoveRecipeBookMember({ actorRole: 'viewer', isSelf: true, targetRole: 'viewer' }),
    ).toBe(true);
  });

  test.for([
    ['viewer', 'viewer', false],
    ['editor', 'viewer', true],
    ['editor', 'owner', false],
    ['owner', 'owner', true],
  ] as const)('%s removing a %s: %s', ([actorRole, targetRole, expected]) => {
    expect(canRemoveRecipeBookMember({ actorRole, isSelf: false, targetRole })).toBe(expected);
  });
});
