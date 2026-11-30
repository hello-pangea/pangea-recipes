import { expect, test } from 'vitest';
import { nextFlagTimestamp } from './recipe-flags.ts';

const now = new Date('2026-06-01T00:00:00.000Z');
const earlier = new Date('2026-01-01T00:00:00.000Z');

test.for([
  [undefined, null, null],
  [undefined, earlier, earlier],
  [true, null, now],
  [true, earlier, earlier],
  [false, earlier, null],
  [false, null, null],
] as const)('requested %s with current %s gives %s', ([requested, current, expected]) => {
  expect(nextFlagTimestamp(requested, current, now)).toStrictEqual(expected);
});
