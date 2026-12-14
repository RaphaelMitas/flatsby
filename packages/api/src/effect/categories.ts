import type {
  CategoryKind,
  CategoryReach,
  CategorySupport,
} from "@flatsby/validators/group-categories";
import { Effect } from "effect";

import { and, asc, eq, inArray, notInArray } from "@flatsby/db";
import {
  expenses,
  groupCategories,
  shoppingListItems,
} from "@flatsby/db/schema";
import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import { getSubcategoryGroup } from "@flatsby/validators/expenses/categories";
import {
  builtinCategoryValues,
  CAPABILITIES_HEADER,
  CATEGORIES_CAPABILITY,
  categoryReach,
  keepsStoredCategory,
  noCategoryReach,
  rowKindsOf,
  SUBCATEGORIES_CAPABILITY,
} from "@flatsby/validators/group-categories";

import { Database } from "./services/Database";

const categorySupportOf = (headers: Headers): CategorySupport => {
  if (headers.get("x-trpc-source") !== "expo-react") return "subcategories";
  const declared = (headers.get(CAPABILITIES_HEADER) ?? "")
    .split(",")
    .map((token) => token.trim());
  if (declared.includes(SUBCATEGORIES_CAPABILITY)) return "subcategories";
  return declared.includes(CATEGORIES_CAPABILITY) ? "categories" : "none";
};

export const categoryRowColumns = {
  kind: groupCategories.kind,
  key: groupCategories.key,
  parent: groupCategories.parent,
  name: groupCategories.name,
  description: groupCategories.description,
  icon: groupCategories.icon,
  color: groupCategories.color,
  hidden: groupCategories.hidden,
};

export const categoryRows = Effect.fn("Categories.categoryRows")(function* (
  groupId: number,
  kind?: CategoryKind,
) {
  const database = yield* Database;
  return yield* database.query("list categories", (db) =>
    db
      .select(categoryRowColumns)
      .from(groupCategories)
      .where(
        and(
          eq(groupCategories.groupId, groupId),
          kind && inArray(groupCategories.kind, rowKindsOf(kind)),
        ),
      )
      .orderBy(asc(groupCategories.createdAt), asc(groupCategories.key)),
  );
});

export const categoryReachOf = Effect.fn("Categories.categoryReachOf")(
  function* (headers: Headers, groupId: number, kind: CategoryKind) {
    const support = categorySupportOf(headers);
    if (support === "none" && kind === "shopping") return noCategoryReach;
    const rows = yield* categoryRows(groupId, kind);
    return categoryReach(kind, rows, support);
  },
);

export const keepsStoredValue = Effect.fn("Categories.keepsStoredValue")(
  function* (
    headers: Headers,
    groupId: number,
    kind: CategoryKind,
    sent: string,
    stored: string,
  ) {
    if (!isCustomCategoryKey(stored))
      return keepsStoredCategory(kind, sent, stored, noCategoryReach);
    const reach = yield* categoryReachOf(headers, groupId, kind);
    return keepsStoredCategory(kind, sent, stored, reach);
  },
);

export const expenseGroupOf = Effect.fn("Categories.expenseGroupOf")(function* (
  groupId: number,
  subcategory: string,
) {
  if (!isCustomCategoryKey(subcategory))
    return getSubcategoryGroup(subcategory);
  const rows = yield* categoryRows(groupId, "expense");
  const { parents } = categoryReach("expense", rows, "subcategories");
  return getSubcategoryGroup(subcategory, parents);
});

const categoryColumns = {
  shopping: shoppingListItems.categoryId,
  expense: expenses.subcategory,
};

export const readsAsOther = (
  kind: CategoryKind,
  { known, standIns }: CategoryReach,
) =>
  notInArray(categoryColumns[kind], [
    ...builtinCategoryValues[kind].filter((value) => value !== "other"),
    ...known,
    ...standIns.keys(),
  ]);
