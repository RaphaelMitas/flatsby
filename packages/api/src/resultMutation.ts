import type {
  QueryClient,
  QueryFilters,
  QueryKey,
} from "@tanstack/react-query";

import type { ApiErrorResult, ApiResult } from "./errors";

type ApiErrorType = ApiErrorResult["error"]["type"];

export type QuerySnapshot = { queryKey: QueryKey; previous: unknown }[];

export const PENDING_ID = -1;
export const temporaryId = () => -Date.now();

export const isPendingId = (id: number) => id < 0;

export const restoreSnapshot =
  (queryClient: QueryClient) => (snapshot: QuerySnapshot) => {
    for (const { queryKey, previous } of snapshot)
      queryClient.setQueryData(queryKey, previous);
  };

interface ResultMutationOptions<TData, TInput, TContext> {
  onMutate?: (input: TInput) => TContext | Promise<TContext>;
  rollback?: (context: NonNullable<TContext>) => void;
  onFailure?: (
    message: string | undefined,
    input: TInput,
    errorType?: ApiErrorType,
  ) => void;
  onSuccess?: (data: TData, input: TInput, context: TContext) => void;
  onSettled?: () => void;
}

export const resultMutation = <TData, TInput, TContext = undefined>({
  onMutate,
  rollback,
  onFailure,
  onSuccess,
  onSettled,
}: ResultMutationOptions<TData, TInput, TContext>) => {
  const fail = (
    context: TContext | undefined,
    message: string | undefined,
    input: TInput,
    errorType?: ApiErrorType,
  ) => {
    if (context != null) rollback?.(context);
    onFailure?.(message, input, errorType);
  };
  return {
    onMutate,
    onError: (_error: unknown, input: TInput, context: TContext | undefined) =>
      fail(context, undefined, input),
    onSuccess: (result: ApiResult<TData>, input: TInput, context: TContext) => {
      if (result.success) onSuccess?.(result.data, input, context);
      else fail(context, result.error.message, input, result.error.type);
    },
    onSettled,
  };
};

export const failureOf = (
  { data, error }: { data?: ApiResult<unknown>; error: unknown },
  fallback: string,
) => {
  if (data?.success === false) return data.error.message;
  if (error) return fallback;
  return undefined;
};

export const patchResultQuery = <TCached>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  patch: (cached: TCached) => TCached,
) =>
  queryClient.setQueryData<ApiResult<TCached>>(queryKey, (old) =>
    old?.success ? { ...old, data: patch(old.data) } : old,
  );

export interface OptimisticOptions<TData, TInput> {
  onFailure?: (message: string | undefined, input: TInput) => void;
  onSuccess?: (data: TData, input: TInput) => void;
  invalidate?: QueryFilters[];
}

export const optimisticMutation = <TData, TInput, TCached>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  patchFor: (input: TInput) => (cached: TCached) => TCached,
  {
    onFailure,
    onSuccess,
    invalidate = [],
  }: OptimisticOptions<TData, TInput> = {},
) =>
  resultMutation({
    onMutate: async (input: TInput) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      patchResultQuery(queryClient, queryKey, patchFor(input));
      return [{ queryKey, previous }];
    },
    rollback: restoreSnapshot(queryClient),
    onFailure,
    onSuccess,
    onSettled: () => {
      for (const filters of [{ queryKey }, ...invalidate])
        void queryClient.invalidateQueries(filters);
    },
  });
