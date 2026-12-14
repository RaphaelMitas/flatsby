import type { Translate } from "@flatsby/i18n/message-key";
import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  ResolvedCategory,
  ResolvedExpenseCategory,
} from "@flatsby/validators/group-categories";
import type { LucideIcon } from "lucide-react";

import {
  categoryBgColorMap,
  categoryBorderColorMap,
  categoryFillColorMap,
  categoryHoverTextColorMap,
  categoryTextColorMap,
} from "@flatsby/validators/expenses/category-colors";
import {
  categoryDescription,
  categoryLabel,
  expenseCategoryHint,
  expenseCategoryLabel,
} from "@flatsby/validators/group-categories";

export const categoryClasses = (color: CategoryColorKey) => ({
  text: categoryTextColorMap[color],
  hover: categoryHoverTextColorMap[color],
  bg: categoryBgColorMap[color],
  border: categoryBorderColorMap[color],
  fill: categoryFillColorMap[color],
});

export interface CategoryPresentation {
  key: string;
  label: string;
  description: string | null;
  Icon: LucideIcon;
  classes: ReturnType<typeof categoryClasses>;
}

export const presentCategory = (
  category: ResolvedCategory,
  Icon: LucideIcon,
  t: Translate,
): CategoryPresentation => ({
  key: category.key,
  label: categoryLabel(category, t),
  description: categoryDescription(category, t),
  Icon,
  classes: categoryClasses(category.color),
});

export const presentExpenseCategory = (
  category: ResolvedExpenseCategory,
  Icon: LucideIcon,
  t: Translate,
): CategoryPresentation => ({
  key: category.key,
  label: expenseCategoryLabel(category, t),
  description: expenseCategoryHint(category, t),
  Icon,
  classes: categoryClasses(category.color),
});
