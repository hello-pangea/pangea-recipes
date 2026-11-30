export const profileKeys = {
  detail: (profileId: string) => ['profiles', profileId] as const,
};
