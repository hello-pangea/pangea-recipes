const all = ['canonical-ingredients'] as const;

export const canonicalIngredientKeys = {
  all,
  list: () => [...all, 'list'] as const,
  detail: (canonicalIngredientId: string) => [...all, 'detail', canonicalIngredientId] as const,
  mutations: {
    create: [...all, 'create'] as const,
    update: [...all, 'update'] as const,
    delete: [...all, 'delete'] as const,
  },
};
