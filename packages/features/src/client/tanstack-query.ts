import type { UseMutationOptions } from '@tanstack/react-query';

type AsyncFunction = (...args: never[]) => Promise<unknown>;

export type ApiFnReturnType<FnType extends AsyncFunction> = Awaited<ReturnType<FnType>>;

export type MutationConfig<MutationFnType extends AsyncFunction> = Pick<
  UseMutationOptions<ApiFnReturnType<MutationFnType>, Error, Parameters<MutationFnType>[0]>,
  'onSuccess' | 'onError' | 'onSettled'
>;
