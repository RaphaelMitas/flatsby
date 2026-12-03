import type {
  Itemised,
  ItemisedGuessInput,
} from "@flatsby/validators/itemised";
import type { QueryClient, QueryKey } from "@tanstack/react-query";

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
