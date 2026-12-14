import type {
  CategoryKind,
  CategoryRow,
} from "@flatsby/validators/group-categories";
import { useEffect, useMemo } from "react";

import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import {
  resolveCategories,
  resolveExpenseCategories,
  resolveExpenseCategory,
  subcategoriesOfGroup,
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
    const expenseCategories = resolveExpenseCategories(rows ?? noRows);
    const other =
      byKey.get("other") ??
      resolveExpenseCategory("other", expenseCategories).group;
    const noteUnknown = (key: string) => {
      if (rows && isCustomCategoryKey(key) && !refetchedKeys.has(key))
        unknownKeys.add(key);
    };
    const getExpense = (subcategory: string) => {
      const resolved = resolveExpenseCategory(subcategory, expenseCategories);
      if (resolved.key !== subcategory) noteUnknown(subcategory);
      return resolved;
    };

    return {
      categories,
      pickable: (selected?: string) =>
        categories.filter(({ hidden, key }) => !hidden || key === selected),
      get: (key: string) => {
        const category = byKey.get(key);
        if (!category) noteUnknown(key);
        return category ?? other;
      },
      getExpense,
      expenseOptions: (selected?: string) => {
        const options = visibleExpenseCategories(expenseCategories);
        const current =
          selected === undefined
            ? undefined
            : resolveExpenseCategory(selected, expenseCategories);
        return !current || options.some(({ key }) => key === current.key)
          ? options
          : [...options, current];
      },
      subcategoriesOf: (group: string) =>
        subcategoriesOfGroup(expenseCategories, group),
      groupOf: (subcategory = "other") => getExpense(subcategory).group.key,
    };
  }, [kind, rows]);
}
