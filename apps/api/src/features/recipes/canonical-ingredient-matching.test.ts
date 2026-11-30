import { expect, test } from 'vitest';
import {
  ingredientSearchTerms,
  matchCanonicalIngredient,
  type CanonicalIngredientCandidate,
} from './canonical-ingredient-matching.ts';

const candidates: CanonicalIngredientCandidate[] = [
  { id: 'paprika', name: 'paprika', aliases: [] },
  { id: 'scallion', name: 'scallion', aliases: [{ name: 'scallions' }, { name: 'green' }] },
];

test('collects whole names and their words once each', () => {
  expect(ingredientSearchTerms(['Smoked Paprika', 'paprika'])).toStrictEqual([
    'smoked paprika',
    'paprika',
    'smoked',
  ]);
});

test.for([
  ['Smoked Paprika', 'paprika'],
  ['2 scallions, sliced', 'scallion'],
  ['green onions', 'scallion'],
  ['flour', undefined],
] as const)('matches %s to %s', ([name, expected]) => {
  expect(matchCanonicalIngredient(name, candidates)?.id).toBe(expected);
});
