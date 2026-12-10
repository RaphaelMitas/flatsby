import type { CategoryKind } from "@flatsby/validators/group-categories";
import { Effect } from "effect";

import { and, asc, eq, notInArray } from "@flatsby/db";
import {
  expenses,
  groupCategories,
  shoppingListItems,
} from "@flatsby/db/schema";
import { categoryIds } from "@flatsby/validators/categories";
import { expenseSubcategories } from "@flatsby/validators/expenses/categories";
import {
  CAPABILITIES_HEADER,
  CATEGORIES_CAPABILITY,
  keepsStoredCategory,
} from "@flatsby/validators/group-categories";

import { Database } from "./services/Database";

export const noCustomKeys: ReadonlySet<string> = new Set();

const declaresCategories = (headers: Headers) =>
  (headers.get(CAPABILITIES_HEADER) ?? "")
    .split(",")
    .map((token) => token.trim())
    .includes(CATEGORIES_CAPABILITY);

export const isLegacyCategoryClient = (headers: Headers) =>
  headers.get("x-trpc-source") === "expo-react" && !declaresCategories(headers);

export const categoryRowColumns = {
  kind: groupCategories.kind,
  key: groupCategories.key,
  name: groupCategories.name,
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
          kind && eq(groupCategories.kind, kind),
        ),
      )
      .orderBy(asc(groupCategories.createdAt), asc(groupCategories.key)),
  );
});

export const knownCategoryKeys = Effect.fn("Categories.knownCategoryKeys")(
  function* (headers: Headers, groupId: number, kind: CategoryKind) {
    if (isLegacyCategoryClient(headers)) return noCustomKeys;
    const database = yield* Database;
    const rows = yield* database.query("load category keys", (db) =>
      db
        .select({ key: groupCategories.key })
        .from(groupCategories)
        .where(
          and(
            eq(groupCategories.groupId, groupId),
            eq(groupCategories.kind, kind),
          ),
        ),
    );
    return new Set(rows.map(({ key }) => key));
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
    if (!keepsStoredCategory(kind, sent, stored, noCustomKeys)) return false;
    const knownKeys = yield* knownCategoryKeys(headers, groupId, kind);
    return keepsStoredCategory(kind, sent, stored, knownKeys);
  },
);

const categoryColumns = {
  shopping: shoppingListItems.categoryId,
  expense: expenses.subcategory,
};

const builtinValues: Record<CategoryKind, readonly string[]> = {
  shopping: categoryIds,
  expense: expenseSubcategories.map(({ id }) => id),
};

export const readsAsOther = (
  kind: CategoryKind,
  knownKeys: ReadonlySet<string>,
) =>
  notInArray(categoryColumns[kind], [
    ...builtinValues[kind].filter((value) => value !== "other"),
    ...knownKeys,
  ]);
