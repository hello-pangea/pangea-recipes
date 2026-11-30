import { useResizeObserver } from '@mantine/hooks';
import { Grid } from '@mui/material';
import { usePendingRecipeDeletions } from '@repo/features/recipes/client';
import { type RecipeSummary } from '@repo/features/recipes/contracts';
import { RecipeCard } from './RecipeCard';

interface Props {
  recipes?: RecipeSummary[];
  onRemoveFromRecipeBook?: (recipeId: string) => void;
}

export function RecipeGrid({ recipes, onRemoveFromRecipeBook }: Props) {
  const [ref, { width }] = useResizeObserver<HTMLDivElement>();
  const columns = Math.max(1, Math.floor((width + 16) / (256 + 16)));
  // Recipes being deleted leave the grid at once rather than after the server confirms.
  const deleting = usePendingRecipeDeletions();
  const visibleRecipes = recipes?.filter((recipe) => !deleting.has(recipe.id));

  return (
    <Grid ref={ref} container spacing={2} columns={columns}>
      {width !== 0 &&
        visibleRecipes?.map((recipe) => (
          <Grid key={recipe.id} size={1}>
            <RecipeCard
              onRemoveFromRecipeBook={() => {
                onRemoveFromRecipeBook?.(recipe.id);
              }}
              recipe={recipe}
            />
          </Grid>
        ))}
    </Grid>
  );
}
