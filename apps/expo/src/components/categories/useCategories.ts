import type { Translate } from "@flatsby/i18n/message-key";
import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  CategoryKind,
  ResolvedCategory,
  ResolvedExpenseCategory,
} from "@flatsby/validators/group-categories";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { useResolvedCategories } from "@flatsby/api/hooks/useResolvedCategories";
import { AI_AUTO_SELECT } from "@flatsby/validators/categories";
import { AI_AUTO_DETECT } from "@flatsby/validators/expenses/categories";
import {
  categoryBgColorMap,
  categoryBorderColorMap,
  categoryFillColorMap,
  categoryTextColorMap,
} from "@flatsby/validators/expenses/category-colors";
import {
  categoryDescription,
  categoryLabel,
  expenseCategoryHint,
  expenseCategoryLabel,
} from "@flatsby/validators/group-categories";

import type { IconProps } from "~/lib/ui/custom/icons/Icon";
import { trpc } from "~/utils/api";
import { useShoppingStore } from "~/utils/shopping-store";

export interface CategoryLook {
  key: string;
  label: string;
  description: string | null;
  iconName: IconProps["name"];
  color: string;
  bgColor: string;
  borderColor: string;
  fillColor: string;
}

const lookOf = (
  key: string,
  label: string,
  description: string | null,
  iconName: IconProps["name"],
  colorKey: CategoryColorKey,
): CategoryLook => ({
  key,
  label,
  description,
  iconName,
  color: categoryTextColorMap[colorKey],
  bgColor: categoryBgColorMap[colorKey],
  borderColor: categoryBorderColorMap[colorKey],
  fillColor: categoryFillColorMap[colorKey],
});

export const categoryListOptions = (groupId: number | null) =>
  trpc.category.list.queryOptions(
    { groupId: groupId ?? 0 },
    { enabled: groupId !== null, staleTime: 60_000 },
  );

const aiLooks = {
  shopping: (t: Translate) =>
    lookOf(
      AI_AUTO_SELECT,
      t("shoppingCategories.names.ai-auto-select"),
      t("shoppingCategories.descriptions.ai-auto-select"),
      "wand-sparkles",
      "primary",
    ),
  expense: (t: Translate) =>
    lookOf(
      AI_AUTO_DETECT,
      t("expenseCategories.aiAutoDetect"),
      t("expenseCategories.aiAutoDetectDescription"),
      "wand-sparkles",
      "primary",
    ),
} satisfies Record<CategoryKind, (t: Translate) => CategoryLook>;

export function useCategories(kind: CategoryKind) {
  const t = useTranslations();
  const { selectedGroupId } = useShoppingStore();
  const { data, refetch } = useQuery(categoryListOptions(selectedGroupId));
  const resolved = useResolvedCategories(
    kind,
    data?.success ? data.data : undefined,
    refetch,
  );

  const look = (category: ResolvedCategory) =>
    lookOf(
      category.key,
      categoryLabel(category, t),
      categoryDescription(category, t),
      category.icon,
      category.color,
    );

  const lookExpense = (category: ResolvedExpenseCategory) =>
    lookOf(
      category.key,
      expenseCategoryLabel(category, t),
      expenseCategoryHint(category, t),
      category.icon,
      category.color,
    );

  const ai = aiLooks[kind](t);

  return {
    categories: resolved.categories,
    pickable: (selected?: string) => resolved.pickable(selected).map(look),
    ai,
    look,
    get: (key: string) => (key === ai.key ? ai : look(resolved.get(key))),
    getExpense: (subcategory?: string) =>
      subcategory === undefined
        ? ai
        : lookExpense(resolved.getExpense(subcategory)),
    expenseOptions: (selected?: string) =>
      resolved.expenseOptions(selected).map(lookExpense),
    subcategoriesOf: resolved.subcategoriesOf,
    groupOf: (subcategory?: string) =>
      resolved.getExpense(subcategory ?? "other").group.key,
  };
}
