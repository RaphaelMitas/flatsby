import type {
  CategoryKind,
  CategoryRow,
} from "@flatsby/validators/group-categories";
import { useEffect, useMemo } from "react";

import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import {
  resolveCategories,
  resolveExpenseCategory,
  visibleExpenseCategories,
} from "@flatsby/validators/group-categories";

const noRows: CategoryRow[] = [];
const unknownKeys = new Set<string>();
const refetchedKeys = new Set<string>();

export function useResolvedCategories(
  kind: CategoryKind,
  rows: CategoryRow[] | undefined,
  refetch: () => unknown,
) {
  useEffect(() => {
    if (unknownKeys.size === 0) return;
    for (const key of unknownKeys) refetchedKeys.add(key);
    unknownKeys.clear();
    void refetch();
  });

  return useMemo(() => {
    const categories = resolveCategories(kind, rows ?? noRows);
    const byKey = new Map(
      categories.map((category) => [category.key, category]),
    );
    const other = resolveExpenseCategory("other", categories).group;
    const noteUnknown = (key: string) => {
      if (rows && isCustomCategoryKey(key) && !refetchedKeys.has(key))
        unknownKeys.add(key);
    };

    return {
      isLoaded: rows !== undefined,
      categories,
      pickable: (selected?: string) =>
        categories.filter(({ hidden, key }) => !hidden || key === selected),
      get: (key: string) => {
        const category = byKey.get(key);
        if (!category) noteUnknown(key);
        return category ?? other;
      },
      getExpense: (subcategory: string) => {
        const resolved = resolveExpenseCategory(subcategory, categories);
        if (resolved.key !== subcategory) noteUnknown(subcategory);
        return resolved;
      },
      expenseOptions: (selected?: string) => {
        const options = visibleExpenseCategories(categories);
        const current =
          selected === undefined
            ? undefined
            : resolveExpenseCategory(selected, categories);
        return !current || options.some(({ key }) => key === current.key)
          ? options
          : [...options, current];
      },
    };
  }, [kind, rows]);
}
