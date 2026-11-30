const all = ['recipe-books'] as const;

export const recipeBookKeys = {
  all,
  lists: () => [...all, 'list'] as const,
  list: (filter: { userId: string }) => [...all, 'list', { userId: filter.userId }] as const,
  detail: (recipeBookId: string) => [...all, 'detail', recipeBookId] as const,
  mutations: {
    create: [...all, 'create'] as const,
    update: [...all, 'update'] as const,
    delete: [...all, 'delete'] as const,
    addRecipe: [...all, 'add-recipe'] as const,
    removeRecipe: [...all, 'remove-recipe'] as const,
    inviteMembers: [...all, 'invite-members'] as const,
    deleteMember: [...all, 'delete-member'] as const,
    deleteInvite: [...all, 'delete-invite'] as const,
  },
};
