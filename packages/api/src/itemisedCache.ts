import type {
  Itemised,
  ItemisedGuessInput,
} from "@flatsby/validators/itemised";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { replaceEqualDeep } from "@tanstack/react-query";

import type { OptimisticOptions } from "./resultMutation";
import { patchResultQuery, resultMutation } from "./resultMutation";

const patchGuesses = (
  queryClient: QueryClient,
  itemisedKey: QueryKey,
  groupMemberId: number,
  { question, value }: ItemisedGuessInput,
  keep: boolean,
) =>
  patchResultQuery<Itemised | null>(
    queryClient,
    itemisedKey,
    (itemised) =>
      itemised && {
        ...itemised,
        guesses: [
          ...itemised.guesses.filter(
            (guess) =>
              guess.question !== question ||
              guess.groupMemberId !== groupMemberId,
          ),
          ...(keep ? [{ question, groupMemberId, value }] : []),
        ],
      },
  );

export const itemisedGuessMutation = <TData>(
  queryClient: QueryClient,
  itemisedKey: QueryKey,
  groupMemberId: number,
  { onFailure, onSuccess }: OptimisticOptions<TData, ItemisedGuessInput>,
) =>
  resultMutation({
    onMutate: async (input: ItemisedGuessInput) => {
      await queryClient.cancelQueries({ queryKey: itemisedKey });
      patchGuesses(queryClient, itemisedKey, groupMemberId, input, true);
      return input;
    },
    rollback: (input: ItemisedGuessInput) =>
      patchGuesses(queryClient, itemisedKey, groupMemberId, input, false),
    onFailure,
    onSuccess,
    onSettled: () =>
      void queryClient.invalidateQueries({ queryKey: itemisedKey }),
  });

const isShownYear = (result: unknown) =>
  typeof result === "object" &&
  result !== null &&
  "success" in result &&
  result.success === true &&
  "data" in result &&
  result.data !== null;

export const keepShownYear = (previous: unknown, next: unknown) =>
  isShownYear(previous) && !isShownYear(next)
    ? previous
    : replaceEqualDeep(previous, next);
