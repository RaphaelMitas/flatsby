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
      categories,
      visible: categories.filter((category) => !category.hidden),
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
      expenseOptions: () => visibleExpenseCategories(categories),
    };
  }, [kind, rows]);
}
