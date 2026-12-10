import { z } from "zod/v4";

import type { CategoryIcon } from "./category-icons";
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

export type CategoryId = (typeof categoryIds)[number];

const categoryIdSet = new Set<string>(categoryIds);
export function isCategoryId(value: string): value is CategoryId {
  return categoryIdSet.has(value);
}

export const AI_AUTO_SELECT = "ai-auto-select";

export const categoryIdSchema = z.enum(categoryIds);

export const categoryKeySchema = z.string().min(1).max(50);

export const categoryCountsSchema = z.object({
  counts: z.record(z.string(), z.number()),
  total: z.number(),
});

const builtinRank = (key: string) =>
  isCategoryId(key) ? categoryIds.indexOf(key) : categoryIds.length;

export const topCategories = (
  counts: Record<string, number | undefined>,
  limit?: number,
) =>
  Object.keys(counts)
    .filter((key) => (counts[key] ?? 0) > 0)
    .sort(
      (a, b) =>
        (counts[b] ?? 0) - (counts[a] ?? 0) || builtinRank(a) - builtinRank(b),
    )
    .slice(0, limit);

export const shoppingCategoryColorKeys: Record<CategoryId, CategoryColorKey> = {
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

export const shoppingCategoryIcons: Record<CategoryId, CategoryIcon> = {
  produce: "carrot",
  "meat-seafood": "beef",
  dairy: "milk",
  bakery: "cake-slice",
  "frozen-foods": "snowflake",
  beverages: "cup-soda",
  snacks: "cookie",
  pantry: "package",
  "personal-care": "bath",
  household: "house",
  other: "circle-off",
};
