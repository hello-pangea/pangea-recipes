import { getRecipeQueryOptions } from '@repo/features/recipes/client';
import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { CreateRecipePage } from './CreateRecipePage';

const route = getRouteApi('/app/_auth/recipes_/$recipeId/edit');

export function EditRecipePage() {
  const { recipeId } = route.useParams();

  const { data: recipe } = useSuspenseQuery(getRecipeQueryOptions(recipeId));
  const coverImage = recipe.images.at(0);

  return (
    <CreateRecipePage
      updateRecipeId={recipe.id}
      defaultValues={{
        recipeName: recipe.name,
        description: recipe.description,
        linkedRecipes: recipe.linkedRecipeIds.map((linkedRecipeId) => ({
          recipeId: linkedRecipeId,
        })),
        cookTime:
          recipe.cookTimeSeconds === null ? '' : String(Math.round(recipe.cookTimeSeconds / 60)),
        prepTime:
          recipe.prepTimeSeconds === null ? '' : String(Math.round(recipe.prepTimeSeconds / 60)),
        servings: recipe.servings ? String(recipe.servings) : '',
        tryLater: recipe.tryLaterAt !== null,
        image: coverImage ? { url: coverImage.url, id: coverImage.id } : null,
        ingredientGroups: recipe.ingredientGroups.map((ingredientGroup) => ({
          id: ingredientGroup.id,
          name: ingredientGroup.name,
          ingredients: ingredientGroup.ingredients.map((ingredient) => ({
            id: ingredient.id,
            name: ingredient.name,
            quantity: ingredient.quantity as unknown as number,
            unit: ingredient.unit,
            notes: ingredient.notes,
          })),
        })),
        instructionGroups: recipe.instructionGroups.map((instructionGroup) => ({
          id: instructionGroup.id,
          name: instructionGroup.name,
          instructions: instructionGroup.instructions,
        })),
        nutrition: recipe.nutrition,
      }}
    />
  );
}
