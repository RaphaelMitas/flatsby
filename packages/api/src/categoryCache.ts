import type {
  CategoryRow,
  SaveCategoryInput,
} from "@flatsby/validators/group-categories";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { onlineManager } from "@tanstack/react-query";

import type { OptimisticOptions } from "./resultMutation";
import { optimisticMutation } from "./resultMutation";
import { neverAnswered } from "./trpcFailure";

const MAX_UNANSWERED_RETRIES = 2;

const withSaved =
  ({ groupId: _groupId, ...saved }: SaveCategoryInput) =>
  (rows: CategoryRow[]) => {
    const isSaved = (row: CategoryRow) =>
      row.kind === saved.kind && row.key === saved.key;
    return rows.some(isSaved)
      ? rows.map((row) => (isSaved(row) ? saved : row))
      : [...rows, saved];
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
