/** Candidate canonical ingredients for linking, with their aliases. */
export interface CanonicalIngredientCandidate {
  id: string;
  name: string;
  aliases: { name: string }[];
}

/** Whole names and their individual words, lowercased and de-duplicated. */
export function ingredientSearchTerms(names: readonly string[]) {
  const lowered = names.map((name) => name.toLocaleLowerCase());
  const words = lowered.flatMap((name) => name.split(' '));

  return [...new Set([...lowered, ...words].filter(Boolean))];
}

/**
 * Links an ingredient to a canonical one: first any canonical name contained in
 * the ingredient's name ("smoked paprika" → "paprika"), then an exact word match
 * on a name or alias ("scallions" via the alias "scallions").
 */
export function matchCanonicalIngredient(
  ingredientName: string,
  candidates: readonly CanonicalIngredientCandidate[],
) {
  const name = ingredientName.toLocaleLowerCase();
  const words = new Set(name.split(' ').filter(Boolean));

  return (
    candidates.find((candidate) => name.includes(candidate.name)) ??
    candidates.find(
      (candidate) =>
        words.has(candidate.name) || candidate.aliases.some((alias) => words.has(alias.name)),
    )
  );
}
