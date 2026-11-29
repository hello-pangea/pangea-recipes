import { useMutationState, type MutationKey, type UseMutationOptions } from '@tanstack/react-query';

/** The options factory associates an operation's unique key with its variables. */
export function usePendingMutationVariables<Data, Variables>(
  options: UseMutationOptions<Data, Error, Variables> & { mutationKey: MutationKey },
) {
  return useMutationState({
    filters: { mutationKey: options.mutationKey, exact: true, status: 'pending' },
    select: (mutation) => mutation.state.variables as Variables,
  });
}

export function usePendingMutationOperations<Data, Variables>(
  options: UseMutationOptions<Data, Error, Variables> & { mutationKey: MutationKey },
) {
  return useMutationState({
    filters: { mutationKey: options.mutationKey, exact: true, status: 'pending' },
    select: (mutation) => ({
      order: mutation.mutationId,
      variables: mutation.state.variables as Variables,
    }),
  });
}
