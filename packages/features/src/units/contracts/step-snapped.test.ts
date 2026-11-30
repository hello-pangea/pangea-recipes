import { describe, expect, test } from 'vitest';
import { stepDownSnapped, stepUpSnapped } from './step-snapped.ts';

const steps = [0.25, 0.5, 1, 2];

describe('stepUpSnapped', () => {
  test.for([
    [0, 0.25],
    [0.1, 0.25],
    [0.5, 1],
    [0.75, 1],
    [1, 2],
  ] as const)('steps %s up to %s', ([value, expected]) => {
    expect(stepUpSnapped({ value, steps })).toBe(expected);
  });

  test.for([
    [2, 3],
    [3, 4],
    [2.5, 3],
  ] as const)('past the last step, steps %s up by 1 to %s', ([value, expected]) => {
    expect(stepUpSnapped({ value, steps, stepUpBy: 1 })).toBe(expected);
  });

  test('stays at the value past the last step without an increment', () => {
    expect(stepUpSnapped({ value: 5, steps })).toBe(5);
  });

  test('returns the value when there are no steps', () => {
    expect(stepUpSnapped({ value: 3, steps: [] })).toBe(3);
  });
});

describe('stepDownSnapped', () => {
  test.for([
    [2, 1],
    [1, 0.5],
    [0.75, 0.5],
    [0.25, 0.25],
  ] as const)('steps %s down to %s', ([value, expected]) => {
    expect(stepDownSnapped({ value, steps })).toBe(expected);
  });

  test.for([
    [4, 3],
    [3.5, 3],
  ] as const)('past the last step, steps %s down by 1 to %s', ([value, expected]) => {
    expect(stepDownSnapped({ value, steps, stepDownBy: 1 })).toBe(expected);
  });

  test('falls back to the last step without an increment', () => {
    expect(stepDownSnapped({ value: 5, steps })).toBe(2);
  });
});
