import { z } from "zod/v4";

import type { CategoryColorKey } from "./expenses/category-colors";

export const categoryIds = [
  "produce",
  "meat-seafood",
  "dairy",
  "bakery",
  "frozen-foods",
  "beverages",
  "snacks",
  "pantry",
  "personal-care",
  "household",
  "other",
] as const;

const categoryIdSet = new Set<string>(categoryIds);
export function isCategoryId(value: string): value is CategoryId {
  return categoryIdSet.has(value);
}

export function isCategoryIdWithAiAutoSelect(
  value: string,
): value is CategoryIdWithAiAutoSelect {
  return categorysIdWithAiAutoSelect.includes(
    value as CategoryIdWithAiAutoSelect,
  );
}

export type CategoryId = (typeof categoryIds)[number];

export const topCategories = (
  counts: Partial<Record<CategoryId, number>>,
  limit?: number,
) =>
  categoryIds
    .filter((id) => (counts[id] ?? 0) > 0)
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))
    .slice(0, limit);

export const categorysIdWithAiAutoSelect = [
  ...categoryIds,
  "ai-auto-select",
] as const;

export type CategoryIdWithAiAutoSelect =
  (typeof categorysIdWithAiAutoSelect)[number];

export const categoryIdSchema = z.enum(categoryIds);

export const categorysIdWithAiAutoSelectSchema = z.enum(
  categorysIdWithAiAutoSelect,
);

export const categoryCountsSchema = z.object({
  counts: z.record(categoryIdSchema, z.number().optional()),
  total: z.number(),
});

export const shoppingCategoryColorKeys: Record<
  CategoryIdWithAiAutoSelect,
  CategoryColorKey
> = {
  "ai-auto-select": "primary",
  produce: "green",
  "meat-seafood": "red",
  dairy: "blue",
  bakery: "orange",
  "frozen-foods": "cyan",
  beverages: "purple",
  snacks: "yellow",
  pantry: "orange",
  "personal-care": "pink",
  household: "gray",
  other: "zinc",
};
