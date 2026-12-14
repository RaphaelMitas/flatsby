import type { MessageKey, Translate } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import { msg } from "@flatsby/i18n/message-key";

import type { CategoryId } from "./categories";
import type { CategoryIcon } from "./category-icons";
import type { ExpenseCategoryGroup } from "./expenses/categories";
import type { CategoryColorKey } from "./expenses/category-colors";
import {
  categoryIds,
  categoryKeySchema,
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
  isExpenseCategoryGroup,
} from "./expenses/categories";
import {
  categoryColorSchema,
  isCategoryColorKey,
  pickableCategoryColors,
} from "./expenses/category-colors";

export const categoryKinds = ["shopping", "expense"] as const;
export type CategoryKind = (typeof categoryKinds)[number];
export const categoryKindSchema = z.enum(categoryKinds);

export const SUBCATEGORY_KIND = "expense-sub";
const categoryRowKinds = [...categoryKinds, SUBCATEGORY_KIND] as const;
export type CategoryRowKind = (typeof categoryRowKinds)[number];
export const categoryRowKindSchema = z.enum(categoryRowKinds);

export const rowKindsOf = (kind: CategoryKind): CategoryRowKind[] =>
  kind === "expense" ? ["expense", SUBCATEGORY_KIND] : [kind];

export const MAX_CATEGORY_NAME_LENGTH = 30;
export const MAX_CATEGORY_DESCRIPTION_LENGTH = 80;
export const MAX_VISIBLE_CUSTOM_CATEGORIES = 30;
const MAX_VISIBLE_CUSTOM_SUBCATEGORIES = 20;
export const MAX_CUSTOM_CATEGORY_ROWS = 200;

export const visibleCustomLimit = (kind: CategoryRowKind) =>
  kind === SUBCATEGORY_KIND
    ? MAX_VISIBLE_CUSTOM_SUBCATEGORIES
    : MAX_VISIBLE_CUSTOM_CATEGORIES;

export const CAPABILITIES_HEADER = "x-flatsby-capabilities";
export const CATEGORIES_CAPABILITY = "categories";
export const SUBCATEGORIES_CAPABILITY = "subcategories";
export const CLIENT_CAPABILITIES = [
  CATEGORIES_CAPABILITY,
  SUBCATEGORIES_CAPABILITY,
].join(",");

export const newCustomCategoryKey = () =>
  `custom-${Math.floor(Math.random() * 0x100000000)
    .toString(16)
    .padStart(8, "0")}`;

export const categoryRowSchema = z.object({
  kind: z.string(),
  key: z.string(),
  parent: z.string().nullable(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  icon: z.string().nullable(),
  color: z.string().nullable(),
  hidden: z.boolean(),
});
export type CategoryRow = z.infer<typeof categoryRowSchema>;

interface BuiltinCategory {
  key: string;
  defaultName: MessageKey;
  defaultDescription: MessageKey | null;
  icon: CategoryIcon;
  color: CategoryColorKey;
}

const shoppingBuiltin = (id: CategoryId): BuiltinCategory => ({
  key: id,
  defaultName: msg(`shoppingCategories.names.${id}`),
  defaultDescription: msg(`shoppingCategories.descriptions.${id}`),
  icon: shoppingCategoryIcons[id],
  color: shoppingCategoryColorKeys[id],
});

const expenseBuiltin = (group: ExpenseCategoryGroup): BuiltinCategory => ({
  key: group,
  defaultName: msg(`expenseCategories.groups.${group}`),
  defaultDescription: null,
  icon: expenseCategoryGroupIcons[group],
  color: expenseCategoryGroupColorKeys[group],
});

type BuiltinSubcategory = (typeof expenseSubcategories)[number];

const subcategoryBuiltin = ({
  id,
  group,
  icon,
}: BuiltinSubcategory): BuiltinCategory => ({
  key: id,
  defaultName: msg(`expenseCategories.subcategories.${id}`),
  defaultDescription: null,
  icon,
  color: expenseCategoryGroupColorKeys[group],
});

const editableSubcategories = expenseSubcategories.filter(
  ({ id }) => id !== "other",
);

const builtinCategories: Record<CategoryRowKind, readonly BuiltinCategory[]> = {
  shopping: categoryIds.map(shoppingBuiltin),
  expense: expenseCategoryGroups.map(expenseBuiltin),
  [SUBCATEGORY_KIND]: editableSubcategories.map(subcategoryBuiltin),
};

const otherCategory: Record<CategoryKind, BuiltinCategory> = {
  shopping: shoppingBuiltin("other"),
  expense: expenseBuiltin("other"),
};

const builtinCategory = (kind: CategoryRowKind, key: string) =>
  builtinCategories[kind].find((builtin) => builtin.key === key);

export const categoryTakesIcon = (kind: CategoryRowKind, key: string) =>
  kind !== "expense" || isCustomCategoryKey(key);

export const categoryTakesColor = (kind: CategoryRowKind) =>
  kind !== SUBCATEGORY_KIND;

export const categoryTakesDescription = (kind: CategoryRowKind, key: string) =>
  kind !== "expense" || isCustomCategoryKey(key) || key === "other";

export const holdsSubcategories = (group: string) =>
  group !== "other" &&
  (isExpenseCategoryGroup(group) || isCustomCategoryKey(group));

const restOfGroupKey = (group: string) =>
  isExpenseCategoryGroup(group) && group !== "other" ? `other-${group}` : group;

export const categoryFormTitle = (
  kind: CategoryRowKind,
  isEditing: boolean,
) => {
  if (kind === SUBCATEGORY_KIND)
    return isEditing
      ? msg("categorySettings.subcategories.editTitle")
      : msg("categorySettings.subcategories.newTitle");
  return isEditing
    ? msg("categorySettings.editTitle")
    : msg("categorySettings.newTitle");
};

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, { message: msg("categorySettings.validation.nameRequired") })
  .max(MAX_CATEGORY_NAME_LENGTH, {
    message: msg("categorySettings.validation.nameTooLong"),
  });

const categoryDescriptionSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_CATEGORY_DESCRIPTION_LENGTH, {
    message: msg("categorySettings.validation.descriptionTooLong"),
  });

export const saveCategorySchema = z
  .object({
    groupId: z.number(),
    kind: categoryRowKindSchema,
    key: categoryKeySchema,
    parent: categoryKeySchema.optional(),
    name: categoryNameSchema.nullish(),
    description: categoryDescriptionSchema.nullish(),
    icon: categoryIconSchema.nullish(),
    color: categoryColorSchema.nullish(),
    hidden: z.boolean().optional(),
  })
  .superRefine((input, ctx) => {
    const custom = isCustomCategoryKey(input.key);
    if (!custom && !builtinCategory(input.kind, input.key)) {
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
    if (custom && input.color === null && categoryTakesColor(input.kind)) {
      ctx.addIssue({
        code: "custom",
        path: ["color"],
        message: msg("categorySettings.validation.colorRequired"),
      });
    }
    if (!categoryTakesIcon(input.kind, input.key) && input.icon) {
      ctx.addIssue({ code: "custom", path: ["icon"] });
    }
    if (!categoryTakesColor(input.kind) && input.color) {
      ctx.addIssue({ code: "custom", path: ["color"] });
    }
    if (!categoryTakesDescription(input.kind, input.key) && input.description) {
      ctx.addIssue({ code: "custom", path: ["description"] });
    }
    const takesParent = custom && input.kind === SUBCATEGORY_KIND;
    if (
      input.parent !== undefined &&
      !(takesParent && holdsSubcategories(input.parent))
    ) {
      ctx.addIssue({ code: "custom", path: ["parent"] });
    }
    if (input.key === "other" && input.hidden) {
      ctx.addIssue({ code: "custom", path: ["hidden"] });
    }
  });
export type SaveCategoryInput = z.infer<typeof saveCategorySchema>;

export function savedCategoryLook({
  kind,
  key,
  name,
  description,
  icon,
  color,
  hidden,
}: Omit<SaveCategoryInput, "groupId">) {
  const builtin = builtinCategory(kind, key);
  return {
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
    ...(hidden !== undefined && { hidden }),
    ...(icon !== undefined && { icon: icon === builtin?.icon ? null : icon }),
    ...(color !== undefined && {
      color: color === builtin?.color ? null : color,
    }),
  };
}

export const hasCategoryChange = (input: Omit<SaveCategoryInput, "groupId">) =>
  Object.keys(savedCategoryLook(input)).length > 0;

export interface ResolvedCategory {
  kind: CategoryRowKind;
  key: string;
  name: string | null;
  defaultName: MessageKey | null;
  description: string | null;
  defaultDescription: MessageKey | null;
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
  kind: CategoryRowKind,
  builtin: BuiltinCategory,
  row: CategoryRow | undefined,
): ResolvedCategory => {
  const name = row?.name ?? null;
  const description = row?.description ?? null;
  const icon = iconOr(row?.icon ?? null, builtin.icon);
  const color = colorOr(row?.color ?? null, builtin.color);
  const hidden = row?.hidden ?? false;
  return {
    kind,
    key: builtin.key,
    name,
    defaultName: builtin.defaultName,
    description,
    defaultDescription: builtin.defaultDescription,
    icon,
    color,
    hidden,
    builtin: true,
    changed:
      name !== null ||
      description !== null ||
      icon !== builtin.icon ||
      color !== builtin.color ||
      hidden,
  };
};

const resolveCustom = (
  kind: CategoryRowKind,
  row: CategoryRow,
  other: BuiltinCategory,
): ResolvedCategory => ({
  kind,
  key: row.key,
  name: row.name,
  defaultName: null,
  description: row.description,
  defaultDescription: null,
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

export const filterableCategories = (
  categories: readonly ResolvedCategory[],
  counts: Record<string, number>,
  selected: string | null,
) =>
  categories.filter(
    ({ key, hidden }) => !hidden || (counts[key] ?? 0) > 0 || key === selected,
  );

const isVisibleCustom = ({ builtin, hidden }: ResolvedCategory) =>
  !builtin && !hidden;

export const isCustomCategoryLimitReached = (
  kind: CategoryRowKind,
  categories: readonly ResolvedCategory[],
) => categories.filter(isVisibleCustom).length >= visibleCustomLimit(kind);

export const newCategoryInput = (
  groupId: number,
  kind: CategoryKind,
  categories: readonly ResolvedCategory[],
): SaveCategoryInput => {
  const used = new Set(
    categories.filter(({ hidden }) => !hidden).map(({ color }) => color),
  );
  return {
    groupId,
    kind,
    key: newCustomCategoryKey(),
    name: null,
    icon: "tag",
    color:
      pickableCategoryColors.find((color) => !used.has(color)) ??
      pickableCategoryColors[0],
    hidden: false,
  };
};

export const newSubcategoryInput = (
  groupId: number,
  parent: string,
): SaveCategoryInput => ({
  groupId,
  kind: SUBCATEGORY_KIND,
  key: newCustomCategoryKey(),
  parent,
  name: null,
  icon: "tag",
  hidden: false,
});

export const editCategoryInput = (
  groupId: number,
  { kind, key }: ResolvedCategory,
): SaveCategoryInput => ({ groupId, kind, key });

export const shownCategoryLook = (
  { name, description, icon, color, hidden }: Partial<SaveCategoryInput>,
  category: ResolvedCategory | undefined,
) => ({
  name: name === undefined ? category?.name : name,
  description: description === undefined ? category?.description : description,
  icon: icon === undefined ? category?.icon : icon,
  color: color === undefined ? category?.color : color,
  hidden: hidden ?? category?.hidden ?? false,
});

export const resetCategoryInput = (
  groupId: number,
  { kind, key }: ResolvedCategory,
): SaveCategoryInput => ({
  groupId,
  kind,
  key,
  name: null,
  description: null,
  icon: null,
  color: null,
  hidden: false,
});

export const categoryLabel = (
  category: Pick<ResolvedCategory, "name" | "defaultName">,
  t: Translate,
) =>
  category.name ??
  t(category.defaultName ?? msg("shoppingCategories.names.other"));

export const categoryDescription = (
  category: Pick<ResolvedCategory, "description" | "defaultDescription">,
  t: Translate,
) =>
  category.description ??
  (category.defaultDescription ? t(category.defaultDescription) : null);

export const builtinCategoryValues: Record<CategoryKind, readonly string[]> = {
  shopping: categoryIds,
  expense: expenseSubcategories.map(({ id }) => id),
};

const isBuiltinCategoryValue = (kind: CategoryKind, value: string) =>
  builtinCategoryValues[kind].includes(value);

export const storedCategoryValue = (kind: CategoryKind, value: string) =>
  isBuiltinCategoryValue(kind, value) || isCustomCategoryKey(value)
    ? value
    : "other";

export type CategorySupport = "none" | "categories" | "subcategories";

export interface CategoryReach {
  known: ReadonlySet<string>;
  standIns: ReadonlyMap<string, string>;
  parents: ReadonlyMap<string, string>;
}

export const noCategoryReach: CategoryReach = {
  known: new Set(),
  standIns: new Map(),
  parents: new Map(),
};

export const categoryReach = (
  kind: CategoryKind,
  rows: readonly CategoryRow[],
  support: CategorySupport,
): CategoryReach => {
  const custom = rows.filter(({ key }) => isCustomCategoryKey(key));
  const known = new Set(
    support === "none"
      ? []
      : custom.filter((row) => row.kind === kind).map(({ key }) => key),
  );
  const standIns = new Map<string, string>();
  const parents = new Map<string, string>();
  if (kind !== "expense") return { known, standIns, parents };

  const groups = new Set(
    custom.filter((row) => row.kind === "expense").map(({ key }) => key),
  );
  for (const { kind: rowKind, key, parent } of custom) {
    if (rowKind !== SUBCATEGORY_KIND || parent === null) continue;
    const isBuiltinParent = isExpenseCategoryGroup(parent);
    if (!isBuiltinParent && !groups.has(parent)) continue;
    parents.set(key, parent);
    if (!isBuiltinParent && !known.has(parent)) continue;
    if (support === "subcategories") known.add(key);
    else standIns.set(key, restOfGroupKey(parent));
  }
  return { known, standIns, parents };
};

export const foldCategoryValue = (
  kind: CategoryKind,
  value: string,
  { known, standIns }: CategoryReach,
) =>
  isBuiltinCategoryValue(kind, value) || known.has(value)
    ? value
    : (standIns.get(value) ?? "other");

export const keepsStoredCategory = (
  kind: CategoryKind,
  sent: string,
  stored: string,
  reach: CategoryReach,
) => sent !== stored && foldCategoryValue(kind, stored, reach) === sent;

export interface ResolvedExpenseCategory extends ResolvedCategory {
  group: ResolvedCategory;
  restOfGroup: boolean;
}

const subcategoriesIn = (
  group: ResolvedCategory,
  rows: readonly CategoryRow[],
): ResolvedExpenseCategory[] => {
  const within = (category: ResolvedCategory) => ({
    ...category,
    color: group.color,
    group,
    restOfGroup: false,
  });
  const custom = holdsSubcategories(group.key)
    ? rows
        .filter(
          ({ key, parent }) => isCustomCategoryKey(key) && parent === group.key,
        )
        .map((row) =>
          within(resolveCustom(SUBCATEGORY_KIND, row, otherCategory.expense)),
        )
    : [];
  const restKey = restOfGroupKey(group.key);
  if (restKey === group.key) {
    const restOfGroup = custom.some(({ hidden }) => !hidden);
    return [...custom, { ...group, group, restOfGroup }];
  }
  const builtin = editableSubcategories
    .filter((subcategory) => subcategory.group === group.key)
    .map((subcategory) =>
      within(
        resolveBuiltin(
          SUBCATEGORY_KIND,
          subcategoryBuiltin(subcategory),
          rows.find(({ key }) => key === subcategory.id),
        ),
      ),
    );
  return [
    ...builtin.filter(({ key }) => key !== restKey),
    ...custom,
    ...builtin.filter(({ key }) => key === restKey),
  ];
};

export const resolveExpenseCategories = (
  rows: readonly CategoryRow[],
): ResolvedExpenseCategory[] => {
  const subcategoryRows = rows.filter(({ kind }) => kind === SUBCATEGORY_KIND);
  return resolveCategories("expense", rows).flatMap((group) =>
    subcategoriesIn(group, subcategoryRows),
  );
};

const defaultOtherGroup = resolveBuiltin(
  "expense",
  otherCategory.expense,
  undefined,
);

const defaultOther: ResolvedExpenseCategory = {
  ...defaultOtherGroup,
  group: defaultOtherGroup,
  restOfGroup: false,
};

export const resolveExpenseCategory = (
  subcategory: string,
  categories: readonly ResolvedExpenseCategory[],
) =>
  categories.find(({ key }) => key === subcategory) ??
  categories.find(({ key }) => key === "other") ??
  defaultOther;

export const visibleExpenseCategories = (
  categories: readonly ResolvedExpenseCategory[],
) => categories.filter(({ hidden, group }) => !hidden && !group.hidden);

export const subcategoriesOfGroup = (
  categories: readonly ResolvedExpenseCategory[],
  group: string,
) =>
  categories.filter(
    (category) =>
      category.kind === SUBCATEGORY_KIND && category.group.key === group,
  );

export const expenseCategoryLabel = (
  category: ResolvedExpenseCategory,
  t: Translate,
) =>
  category.restOfGroup
    ? t("expenseCategories.otherOf", { name: categoryLabel(category, t) })
    : categoryLabel(category, t);

export const expenseCategoryHint = (
  category: ResolvedExpenseCategory,
  t: Translate,
) =>
  category.description ??
  (category.kind === SUBCATEGORY_KIND
    ? categoryLabel(category.group, t)
    : null);
