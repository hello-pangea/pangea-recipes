const all = ['recipe-imports'] as const;

export const recipeImportKeys = {
  all,
  list: (filter: { userId: string; status?: string | undefined }) =>
    [...all, 'list', { userId: filter.userId, status: filter.status }] as const,
  mutations: {
    import: [...all, 'import'] as const,
    importQuick: [...all, 'import-quick'] as const,
  },
};
