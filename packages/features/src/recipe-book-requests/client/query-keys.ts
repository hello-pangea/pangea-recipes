const all = ['recipe-book-requests'] as const;

export const recipeBookRequestKeys = {
  all,
  list: (filter: { userId: string; recipeBookId: string }) =>
    [...all, 'list', { userId: filter.userId, recipeBookId: filter.recipeBookId }] as const,
  mutations: {
    request: [...all, 'request'] as const,
    accept: [...all, 'accept'] as const,
    decline: [...all, 'decline'] as const,
  },
};
