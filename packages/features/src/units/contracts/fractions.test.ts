import { expect, test } from 'vitest';
import { numberToFraction } from './fractions.ts';

test.for([
  [2, '2'],
  ['3', '3'],
  [0.5, '1/2'],
  [0.25, '1/4'],
  [1.25, '1 1/4'],
  [0.333, '1/3'],
  [2.6667, '2 2/3'],
  [0.0625, '1/16'],
] as const)('formats %s as %s', ([value, expected]) => {
  expect(numberToFraction(value)).toBe(expected);
});

test.for([
  [0.97, '1'],
  [2.999, '3'],
  [2.01, '2'],
  [0.001, '0'],
] as const)('rounds %s to the whole number %s', ([value, expected]) => {
  expect(numberToFraction(value)).toBe(expected);
});
