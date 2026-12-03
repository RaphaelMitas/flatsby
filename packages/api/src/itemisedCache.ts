import type {
  Itemised,
  ItemisedGuessInput,
} from "@flatsby/validators/itemised";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { replaceEqualDeep } from "@tanstack/react-query";

import type { OptimisticOptions } from "./resultMutation";
import { optimisticMutation } from "./resultMutation";

export const withGuess =
  (groupMemberId: number) =>
  ({ question, value }: ItemisedGuessInput) =>
  (itemised: Itemised | null): Itemised | null =>
    itemised && {
      ...itemised,
      guesses: [
        ...itemised.guesses.filter(
          (guess) =>
            guess.question !== question ||
            guess.groupMemberId !== groupMemberId,
        ),
        { question, groupMemberId, value },
      ],
    };

export const itemisedGuessMutation = <TData>(
  queryClient: QueryClient,
  itemisedKey: QueryKey,
  groupMemberId: number,
  options: OptimisticOptions<TData, ItemisedGuessInput>,
) =>
  optimisticMutation(
    queryClient,
    itemisedKey,
    withGuess(groupMemberId),
    options,
  );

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
