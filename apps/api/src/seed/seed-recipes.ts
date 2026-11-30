import type { CreateRecipeBody } from '@repo/features/recipes/contracts';

export type SeedRecipe = CreateRecipeBody;

const minutes = (count: number) => count * 60;

const autumnSoup: SeedRecipe = {
  name: 'Roasted Autumn Squash Soup',
  description: 'A velvety soup with roasted squash, carrot, and a little smoked paprika.',
  prepTimeSeconds: minutes(15),
  cookTimeSeconds: minutes(45),
  servings: 4,
  favorite: true,
  ingredientGroups: [
    {
      ingredients: [
        { name: 'butternut squash', quantity: 1, unit: null, notes: 'peeled and cubed' },
        { name: 'carrot', quantity: 2, unit: null, notes: 'chopped' },
        { name: 'yellow onion', quantity: 1, unit: null },
        { name: 'vegetable broth', quantity: 4, unit: 'cup' },
        { name: 'paprika', quantity: 1, unit: 'teaspoon', notes: 'smoked' },
        { name: 'salt', quantity: null, unit: null, notes: 'to taste' },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        {
          text: 'Roast the squash, carrot, and onion at 425°F until caramelized, about 30 minutes.',
        },
        { text: 'Simmer the roasted vegetables in the broth with the paprika for 15 minutes.' },
        { text: 'Blend until smooth and season with salt.' },
      ],
    },
  ],
  tags: [{ name: 'soup' }, { name: 'vegetarian' }],
};

const stirFry: SeedRecipe = {
  name: 'Tofu and Bell Pepper Stir-Fry',
  description: 'Crispy tofu with peppers in a garlicky soy glaze.',
  prepTimeSeconds: minutes(10),
  cookTimeSeconds: minutes(15),
  servings: 3,
  ingredientGroups: [
    {
      name: 'Stir-fry',
      ingredients: [
        { name: 'tofu', quantity: 14, unit: 'ounce', notes: 'extra firm, pressed' },
        { name: 'bell pepper', quantity: 2, unit: null, notes: 'sliced' },
        { name: 'neutral oil', quantity: 2, unit: 'tablespoon' },
      ],
    },
    {
      name: 'Sauce',
      ingredients: [
        { name: 'soy sauce', quantity: 3, unit: 'tablespoon' },
        { name: 'garlic powder', quantity: 0.5, unit: 'teaspoon' },
        { name: 'sugar', quantity: 1, unit: 'teaspoon' },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        { text: 'Cube the tofu and fry in the oil until golden on all sides.' },
        { text: 'Add the peppers and cook until just tender.' },
        { text: 'Whisk the sauce, pour it over, and toss until glossy.' },
      ],
    },
  ],
  tags: [{ name: 'dinner' }, { name: 'vegetarian' }],
};

const macAndCheese: SeedRecipe = {
  name: 'Stovetop Mac and Cheese',
  prepTimeSeconds: minutes(5),
  cookTimeSeconds: minutes(20),
  servings: 4,
  tryLater: true,
  ingredientGroups: [
    {
      ingredients: [
        { name: 'elbow macaroni', quantity: 8, unit: 'ounce' },
        { name: 'butter', quantity: 2, unit: 'tablespoon' },
        { name: 'flour', quantity: 2, unit: 'tablespoon' },
        { name: 'milk', quantity: 2, unit: 'cup' },
        { name: 'cheddar cheese', quantity: 2, unit: 'cup', notes: 'shredded' },
        { name: 'black pepper', quantity: null, unit: null },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        { text: 'Boil the macaroni until al dente and drain.' },
        { text: 'Melt the butter, whisk in the flour, then slowly whisk in the milk.' },
        { text: 'Stir in the cheese until melted, then fold in the pasta and season.' },
      ],
    },
  ],
  tags: [{ name: 'dinner' }],
};

const bread: SeedRecipe = {
  name: 'Simple Sandwich Bread',
  prepTimeSeconds: minutes(20),
  cookTimeSeconds: minutes(35),
  servings: 12,
  ingredientGroups: [
    {
      ingredients: [
        { name: 'flour', quantity: 3.5, unit: 'cup' },
        { name: 'instant yeast', quantity: 2.25, unit: 'teaspoon' },
        { name: 'sugar', quantity: 1, unit: 'tablespoon' },
        { name: 'salt', quantity: 1.5, unit: 'teaspoon' },
        { name: 'warm water', quantity: 1.25, unit: 'cup' },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        { text: 'Mix everything into a shaggy dough and knead for 8 minutes.' },
        { text: 'Let rise until doubled, about 1 hour, then shape into a loaf pan.' },
        { text: 'Proof 45 minutes and bake at 375°F for 35 minutes.' },
      ],
    },
  ],
  tags: [{ name: 'baking' }],
};

const coffeeCake: SeedRecipe = {
  name: 'Cinnamon Coffee Cake',
  prepTimeSeconds: minutes(20),
  cookTimeSeconds: minutes(40),
  servings: 9,
  ingredientGroups: [
    {
      name: 'Cake',
      ingredients: [
        { name: 'flour', quantity: 1.5, unit: 'cup' },
        { name: 'sugar', quantity: 0.75, unit: 'cup' },
        { name: 'sour cream', quantity: 1, unit: 'cup' },
        { name: 'egg', quantity: 2, unit: null },
      ],
    },
    {
      name: 'Streusel',
      ingredients: [
        { name: 'brown sugar', quantity: 0.5, unit: 'cup' },
        { name: 'cinnamon', quantity: 2, unit: 'teaspoon' },
        { name: 'butter', quantity: 4, unit: 'tablespoon', notes: 'cold' },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        { text: 'Rub the streusel ingredients together until crumbly.' },
        { text: 'Mix the cake batter and spread half in a greased 8-inch pan.' },
        { text: 'Layer half the streusel, the remaining batter, then the rest of the streusel.' },
        { text: 'Bake at 350°F for 40 minutes.' },
      ],
    },
  ],
  tags: [{ name: 'baking' }, { name: 'breakfast' }],
};

const latte: SeedRecipe = {
  name: 'Maple Oat Latte',
  prepTimeSeconds: minutes(5),
  servings: 1,
  ingredientGroups: [
    {
      ingredients: [
        { name: 'espresso', quantity: 2, unit: 'shot' },
        { name: 'oat milk', quantity: 1, unit: 'cup' },
        { name: 'maple syrup', quantity: 1, unit: 'tablespoon' },
      ],
    },
  ],
  instructionGroups: [
    {
      instructions: [
        { text: 'Pull the espresso shots into a mug with the maple syrup.' },
        { text: 'Steam the oat milk and pour it over.' },
      ],
    },
  ],
  tags: [{ name: 'drinks' }],
};

/** Order matters: the scenario files the first recipes into the shared book. */
export const seedRecipes = {
  avery: [autumnSoup, stirFry, macAndCheese, bread, coffeeCake],
  blake: [latte],
} as const satisfies Record<string, readonly SeedRecipe[]>;
