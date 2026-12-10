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
import { categoryLabel } from "@flatsby/validators/group-categories";

export const categoryClasses = (color: CategoryColorKey) => ({
  text: categoryTextColorMap[color].default,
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
  hidden: boolean;
  classes: ReturnType<typeof categoryClasses>;
}

export const presentCategory = (
  category: ResolvedCategory,
  Icon: LucideIcon,
  t: Translate,
): CategoryPresentation => ({
  key: category.key,
  label: categoryLabel(category, t),
  description: category.description && t(category.description),
  Icon,
  hidden: category.hidden,
  classes: categoryClasses(category.color),
});

export const presentExpenseCategory = (
  category: ResolvedExpenseCategory,
  Icon: LucideIcon,
  t: Translate,
): CategoryPresentation => ({
  key: category.key,
  label: categoryLabel(category, t),
  description: category.group.builtin ? categoryLabel(category.group, t) : null,
  Icon,
  hidden: category.group.hidden,
  classes: categoryClasses(category.color),
});
