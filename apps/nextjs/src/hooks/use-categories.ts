"use client";

import type { CategoryPresentation } from "@flatsby/ui/categories/category-presentation";
import type {
  CategoryKind,
  ResolvedCategory,
  ResolvedExpenseCategory,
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

function useCategoryList() {
  const trpc = useTRPC();
  const { currentGroup } = useGroupContext();
  return trpc.category.list.queryOptions(
    currentGroup ? { groupId: currentGroup.id } : skipToken,
  );
}

export function useCategories(kind: CategoryKind) {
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
    classes: categoryClasses("primary"),
  };

  const present = (category: ResolvedCategory) =>
    presentCategory(category, categoryIconComponents[category.icon], t);

  const presentExpense = (category: ResolvedExpenseCategory) =>
    presentExpenseCategory(category, categoryIconComponents[category.icon], t);

  return {
    categories: resolved.categories,
    pickable: (selected?: string) => resolved.pickable(selected).map(present),
    ai,
    present,
    get: (key: string) => (key === ai.key ? ai : present(resolved.get(key))),
    getExpense: (subcategory?: string) =>
      subcategory === undefined
        ? ai
        : presentExpense(resolved.getExpense(subcategory)),
    expenseOptions: (selected?: string) =>
      resolved.expenseOptions(selected).map(presentExpense),
    subcategoriesOf: resolved.subcategoriesOf,
    groupOf: (subcategory?: string) =>
      resolved.getExpense(subcategory ?? "other").group.key,
  };
}
