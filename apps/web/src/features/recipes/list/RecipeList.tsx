import { Stack } from '@mui/material';
import { usePendingRecipeDeletions } from '@repo/features/recipes/client';
import { type RecipeSummary } from '@repo/features/recipes/contracts';
import { RecipeCell } from './RecipeCell';

interface Props {
  recipes?: RecipeSummary[];
  compact?: boolean;
  onRemoveFromRecipeBook?: (recipeId: string) => void;
}

export function RecipeList({ recipes, compact, onRemoveFromRecipeBook }: Props) {
  // Recipes being deleted leave the list at once rather than after the server confirms.
  const deleting = usePendingRecipeDeletions();
  const visibleRecipes = recipes?.filter((recipe) => !deleting.has(recipe.id));

  return (
    <Stack>
      {visibleRecipes?.map((recipe) => (
        <RecipeCell
          key={recipe.id}
          recipe={recipe}
          compact={compact}
          onRemoveFromRecipeBook={() => {
            onRemoveFromRecipeBook?.(recipe.id);
          }}
        />
      ))}
    </Stack>
  );
}
