const all = ['recipes'] as const;

export const recipeKeys = {
  all,
  lists: () => [...all, 'list'] as const,
  /** Owner and book filters are mutually exclusive in practice; both stay in the key. */
  list: (filter: { userId?: string | undefined; recipeBookId?: string | undefined }) =>
    [...all, 'list', { userId: filter.userId, recipeBookId: filter.recipeBookId }] as const,
  detail: (recipeId: string) => [...all, 'detail', recipeId] as const,
  usedTags: (userId: string) => [...all, 'used-tags', userId] as const,
  mutations: {
    create: [...all, 'create'] as const,
    update: [...all, 'update'] as const,
    delete: [...all, 'delete'] as const,
  },
};
