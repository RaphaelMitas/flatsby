import type { MessageKey, Translate } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import { msg } from "@flatsby/i18n/message-key";

import type { CategoryId } from "./categories";
import type { CategoryIcon } from "./category-icons";
import type {
  ExpenseCategoryGroup,
  ExpenseSubcategoryId,
} from "./expenses/categories";
import type { CategoryColorKey } from "./expenses/category-colors";
import {
  categoryIds,
  categoryKeySchema,
  isCategoryId,
  shoppingCategoryColorKeys,
  shoppingCategoryIcons,
} from "./categories";
import { categoryIconSchema, isCategoryIcon } from "./category-icons";
import { isCustomCategoryKey } from "./category-key";
import {
  expenseCategoryGroupColorKeys,
  expenseCategoryGroupIcons,
  expenseCategoryGroups,
  expenseSubcategories,
  isExpenseSubcategoryId,
} from "./expenses/categories";
import {
  categoryColorSchema,
  isCategoryColorKey,
} from "./expenses/category-colors";

export const categoryKinds = ["shopping", "expense"] as const;
export type CategoryKind = (typeof categoryKinds)[number];
export const categoryKindSchema = z.enum(categoryKinds);

export const MAX_CATEGORY_NAME_LENGTH = 30;
export const MAX_VISIBLE_CUSTOM_CATEGORIES = 30;
export const MAX_CUSTOM_CATEGORY_ROWS = 200;

export const CAPABILITIES_HEADER = "x-flatsby-capabilities";
export const CATEGORIES_CAPABILITY = "categories";

export const newCustomCategoryKey = () =>
  `custom-${Math.floor(Math.random() * 0x100000000)
    .toString(16)
    .padStart(8, "0")}`;

export const categoryRowSchema = z.object({
  kind: z.string(),
  key: z.string(),
  name: z.string().nullable(),
  icon: z.string().nullable(),
  color: z.string().nullable(),
  hidden: z.boolean(),
});
export type CategoryRow = z.infer<typeof categoryRowSchema>;

interface BuiltinCategory {
  key: string;
  defaultName: MessageKey;
  description: MessageKey | null;
  icon: CategoryIcon;
  color: CategoryColorKey;
}

const shoppingBuiltin = (id: CategoryId): BuiltinCategory => ({
  key: id,
  defaultName: msg(`shoppingCategories.names.${id}`),
  description: msg(`shoppingCategories.descriptions.${id}`),
  icon: shoppingCategoryIcons[id],
  color: shoppingCategoryColorKeys[id],
});

const expenseBuiltin = (group: ExpenseCategoryGroup): BuiltinCategory => ({
  key: group,
  defaultName: msg(`expenseCategories.groups.${group}`),
  description: null,
  icon: expenseCategoryGroupIcons[group],
  color: expenseCategoryGroupColorKeys[group],
});

const builtinCategories: Record<CategoryKind, readonly BuiltinCategory[]> = {
  shopping: categoryIds.map(shoppingBuiltin),
  expense: expenseCategoryGroups.map(expenseBuiltin),
};

const otherCategory: Record<CategoryKind, BuiltinCategory> = {
  shopping: shoppingBuiltin("other"),
  expense: expenseBuiltin("other"),
};

const builtinKeys: Record<CategoryKind, readonly string[]> = {
  shopping: categoryIds,
  expense: expenseCategoryGroups,
};

export const builtinCategoryKeys = (kind: CategoryKind) => builtinKeys[kind];

const isBuiltinCategoryKey = (kind: CategoryKind, key: string) =>
  builtinKeys[kind].includes(key);

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, { message: msg("categorySettings.validation.nameRequired") })
  .max(MAX_CATEGORY_NAME_LENGTH, {
    message: msg("categorySettings.validation.nameTooLong"),
  });

export const saveCategorySchema = z
  .object({
    groupId: z.number(),
    kind: categoryKindSchema,
    key: categoryKeySchema,
    name: categoryNameSchema.nullable(),
    icon: categoryIconSchema.nullable(),
    color: categoryColorSchema.nullable(),
    hidden: z.boolean(),
  })
  .superRefine((input, ctx) => {
    const custom = isCustomCategoryKey(input.key);
    if (!custom && !isBuiltinCategoryKey(input.kind, input.key)) {
      ctx.addIssue({ code: "custom", path: ["key"] });
    }
    if (custom && input.name === null) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: msg("categorySettings.validation.nameRequired"),
      });
    }
    if (custom && input.icon === null) {
      ctx.addIssue({
        code: "custom",
        path: ["icon"],
        message: msg("categorySettings.validation.iconRequired"),
      });
    }
    if (custom && input.color === null) {
      ctx.addIssue({
        code: "custom",
        path: ["color"],
        message: msg("categorySettings.validation.colorRequired"),
      });
    }
    if (!custom && input.kind === "expense" && input.icon !== null) {
      ctx.addIssue({ code: "custom", path: ["icon"] });
    }
    if (input.key === "other" && input.hidden) {
      ctx.addIssue({ code: "custom", path: ["hidden"] });
    }
  });
export type SaveCategoryInput = z.infer<typeof saveCategorySchema>;

export interface ResolvedCategory {
  kind: CategoryKind;
  key: string;
  name: string | null;
  defaultName: MessageKey | null;
  description: MessageKey | null;
  icon: CategoryIcon;
  color: CategoryColorKey;
  hidden: boolean;
  builtin: boolean;
  changed: boolean;
}

const iconOr = (icon: string | null, fallback: CategoryIcon) =>
  icon !== null && isCategoryIcon(icon) ? icon : fallback;

const colorOr = (color: string | null, fallback: CategoryColorKey) =>
  color !== null && isCategoryColorKey(color) ? color : fallback;

const resolveBuiltin = (
  kind: CategoryKind,
  builtin: BuiltinCategory,
  row: CategoryRow | undefined,
): ResolvedCategory => {
  const name = row?.name ?? null;
  const icon = iconOr(row?.icon ?? null, builtin.icon);
  const color = colorOr(row?.color ?? null, builtin.color);
  const hidden = row?.hidden ?? false;
  return {
    kind,
    key: builtin.key,
    name,
    defaultName: builtin.defaultName,
    description: builtin.description,
    icon,
    color,
    hidden,
    builtin: true,
    changed:
      name !== null ||
      icon !== builtin.icon ||
      color !== builtin.color ||
      hidden,
  };
};

const resolveCustom = (
  kind: CategoryKind,
  row: CategoryRow,
  other: BuiltinCategory,
): ResolvedCategory => ({
  kind,
  key: row.key,
  name: row.name,
  defaultName: null,
  description: null,
  icon: iconOr(row.icon, other.icon),
  color: colorOr(row.color, other.color),
  hidden: row.hidden,
  builtin: false,
  changed: false,
});

export const resolveCategories = (
  kind: CategoryKind,
  rows: readonly CategoryRow[],
): ResolvedCategory[] => {
  const rowByKey = new Map(
    rows.filter((row) => row.kind === kind).map((row) => [row.key, row]),
  );
  const builtins = builtinCategories[kind].map((builtin) =>
    resolveBuiltin(kind, builtin, rowByKey.get(builtin.key)),
  );
  const custom = [...rowByKey.values()]
    .filter((row) => isCustomCategoryKey(row.key))
    .map((row) => resolveCustom(kind, row, otherCategory[kind]));
  return [
    ...builtins.filter(({ key }) => key !== "other"),
    ...custom,
    ...builtins.filter(({ key }) => key === "other"),
  ];
};

export const categoryLabel = (
  category: Pick<ResolvedCategory, "name" | "defaultName">,
  t: Translate,
) =>
  category.name ??
  t(category.defaultName ?? msg("shoppingCategories.names.other"));

export const isBuiltinCategoryValue = (kind: CategoryKind, value: string) =>
  kind === "shopping" ? isCategoryId(value) : isExpenseSubcategoryId(value);

export const storedCategoryValue = (kind: CategoryKind, value: string) =>
  isBuiltinCategoryValue(kind, value) || isCustomCategoryKey(value)
    ? value
    : "other";

export const foldCategoryValue = (
  kind: CategoryKind,
  value: string,
  knownKeys: ReadonlySet<string>,
) =>
  isBuiltinCategoryValue(kind, value) ||
  (isCustomCategoryKey(value) && knownKeys.has(value))
    ? value
    : "other";

export const keepsStoredCategory = (
  kind: CategoryKind,
  sent: string,
  stored: string,
  knownKeys: ReadonlySet<string>,
) =>
  sent === "other" &&
  stored !== "other" &&
  foldCategoryValue(kind, stored, knownKeys) === "other";

export interface ResolvedExpenseCategory {
  key: string;
  group: ResolvedCategory;
  name: string | null;
  defaultName: MessageKey | null;
  icon: CategoryIcon;
  color: CategoryColorKey;
}

const defaultOtherGroup = resolveBuiltin(
  "expense",
  otherCategory.expense,
  undefined,
);

const groupIn = (groups: readonly ResolvedCategory[], key: string) =>
  groups.find((group) => group.key === key);

const otherGroupIn = (groups: readonly ResolvedCategory[]) =>
  groupIn(groups, "other") ?? defaultOtherGroup;

export const resolveExpenseCategory = (
  subcategory: string,
  groups: readonly ResolvedCategory[],
): ResolvedExpenseCategory => {
  const custom = isCustomCategoryKey(subcategory)
    ? groupIn(groups, subcategory)
    : undefined;
  if (custom) {
    return {
      key: subcategory,
      group: custom,
      name: custom.name,
      defaultName: null,
      icon: custom.icon,
      color: custom.color,
    };
  }
  const builtin = expenseSubcategories.find(({ id }) => id === subcategory);
  const definition: { id: ExpenseSubcategoryId; icon: CategoryIcon } =
    builtin ?? { id: "other", icon: "circle-question-mark" };
  const group =
    (builtin && groupIn(groups, builtin.group)) ?? otherGroupIn(groups);
  return {
    key: definition.id,
    group,
    name: null,
    defaultName: msg(`expenseCategories.subcategories.${definition.id}`),
    icon: definition.icon,
    color: group.color,
  };
};

export const visibleExpenseCategories = (
  groups: readonly ResolvedCategory[],
): ResolvedExpenseCategory[] =>
  groups
    .filter((group) => !group.hidden)
    .flatMap((group) =>
      group.builtin
        ? expenseSubcategories
            .filter((subcategory) => subcategory.group === group.key)
            .map((subcategory) =>
              resolveExpenseCategory(subcategory.id, groups),
            )
        : [resolveExpenseCategory(group.key, groups)],
    );
