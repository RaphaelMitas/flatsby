"use client";

import type { CategoryPresentation } from "@flatsby/ui/categories/category-presentation";
import type {
  CategoryKind,
  ResolvedCategory,
} from "@flatsby/validators/group-categories";
import { skipToken, useQuery } from "@tanstack/react-query";
import { WandSparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { useResolvedCategories } from "@flatsby/api/hooks/useResolvedCategories";
import { categoryIconComponents } from "@flatsby/ui/categories/category-icons";
import {
  categoryClasses,
  presentCategory,
  presentExpenseCategory,
} from "@flatsby/ui/categories/category-presentation";
import { AI_AUTO_SELECT } from "@flatsby/validators/categories";
import { AI_AUTO_DETECT } from "@flatsby/validators/expenses/categories";

import { useGroupContext } from "~/app/_components/context/group-context";
import { useTRPC } from "~/trpc/react";

export interface Categories {
  categories: ResolvedCategory[];
  pickable: (selected?: string) => CategoryPresentation[];
  ai: CategoryPresentation;
  present: (category: ResolvedCategory) => CategoryPresentation;
  get: (key: string) => CategoryPresentation;
}

export interface ExpenseCategories extends Categories {
  getExpense: (subcategory: string) => CategoryPresentation;
  expenseOptions: (selected?: string) => CategoryPresentation[];
}

function useCategoryList() {
  const trpc = useTRPC();
  const { currentGroup } = useGroupContext();
  return trpc.category.list.queryOptions(
    currentGroup ? { groupId: currentGroup.id } : skipToken,
  );
}

export function useCategories(kind: "shopping"): Categories;
export function useCategories(kind: "expense"): ExpenseCategories;
export function useCategories(kind: CategoryKind): Categories;
export function useCategories(kind: CategoryKind): ExpenseCategories {
  const t = useTranslations();
  const { data, refetch } = useQuery(useCategoryList());
  const resolved = useResolvedCategories(
    kind,
    data?.success ? data.data : undefined,
    refetch,
  );

  const ai: CategoryPresentation = {
    key: kind === "shopping" ? AI_AUTO_SELECT : AI_AUTO_DETECT,
    label:
      kind === "shopping"
        ? t("shoppingCategories.names.ai-auto-select")
        : t("expenseCategories.aiAutoDetect"),
    description:
      kind === "shopping"
        ? t("shoppingCategories.descriptions.ai-auto-select")
        : t("expenseCategories.aiAutoDetectDescription"),
    Icon: WandSparkles,
    hidden: false,
    classes: categoryClasses("primary"),
  };

  const present = (category: ResolvedCategory) =>
    presentCategory(category, categoryIconComponents[category.icon], t);

  const getExpense = (subcategory: string) => {
    if (subcategory === ai.key) return ai;
    const category = resolved.getExpense(subcategory);
    return presentExpenseCategory(
      category,
      categoryIconComponents[category.icon],
      t,
    );
  };

  return {
    categories: resolved.categories,
    pickable: (selected?: string) => resolved.pickable(selected).map(present),
    ai,
    present,
    get: (key: string) => (key === ai.key ? ai : present(resolved.get(key))),
    getExpense,
    expenseOptions: (selected?: string) =>
      resolved.expenseOptions(selected).map(({ key }) => getExpense(key)),
  };
}
