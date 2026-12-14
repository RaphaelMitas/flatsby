import type {
  CategoryRow,
  SaveCategoryInput,
} from "@flatsby/validators/group-categories";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { onlineManager } from "@tanstack/react-query";

import { savedCategoryLook } from "@flatsby/validators/group-categories";

import type { OptimisticOptions } from "./resultMutation";
import { optimisticMutation } from "./resultMutation";
import { neverAnswered } from "./trpcFailure";

const MAX_UNANSWERED_RETRIES = 2;

const withSaved = (input: SaveCategoryInput) => (rows: CategoryRow[]) => {
  const { kind, key } = input;
  const look = savedCategoryLook(input);
  const isSaved = (row: CategoryRow) => row.kind === kind && row.key === key;
  return rows.some(isSaved)
    ? rows.map((row) => (isSaved(row) ? { ...row, ...look } : row))
    : [
        ...rows,
        {
          kind,
          key,
          parent: input.parent ?? null,
          name: null,
          description: null,
          icon: null,
          color: null,
          hidden: false,
          ...look,
        },
      ];
};

export const categorySaveMutation = (
  queryClient: QueryClient,
  categoriesKey: QueryKey,
  options: OptimisticOptions<CategoryRow, SaveCategoryInput>,
) => ({
  ...optimisticMutation<CategoryRow, SaveCategoryInput, CategoryRow[]>(
    queryClient,
    categoriesKey,
    withSaved,
    options,
  ),
  networkMode: "always" as const,
  retry: (failureCount: number, error: unknown) =>
    failureCount < MAX_UNANSWERED_RETRIES &&
    onlineManager.isOnline() &&
    neverAnswered(error),
});
