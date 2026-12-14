import { z } from "zod/v4";

import type { CategoryIcon } from "../category-icons";
import type { CategoryColorKey } from "./category-colors";
import { isCustomCategoryKey } from "../category-key";

export const expenseCategoryGroups = [
  "food-drinks",
  "transport",
  "shopping",
  "entertainment",
  "housing",
  "utilities",
  "health",
  "travel",
  "subscriptions",
  "education",
  "gifts",
  "other",
] as const;

export type ExpenseCategoryGroup = (typeof expenseCategoryGroups)[number];

export const expenseCategoryGroupColorKeys: Record<
  ExpenseCategoryGroup,
  CategoryColorKey
> = {
  "food-drinks": "green",
  transport: "blue",
  shopping: "cyan",
  entertainment: "pink",
  housing: "purple",
  utilities: "gray",
  health: "red",
  travel: "blue",
  subscriptions: "orange",
  education: "yellow",
  gifts: "pink",
  other: "zinc",
};

const subcategoryDefinitions = [
  {
    id: "restaurant",
    group: "food-drinks",
    icon: "utensils",
  },
  { id: "coffee", group: "food-drinks", icon: "coffee" },
  { id: "bar", group: "food-drinks", icon: "wine" },
  {
    id: "groceries",
    group: "food-drinks",
    icon: "shopping-cart",
  },
  {
    id: "fast-food",
    group: "food-drinks",
    icon: "pizza",
  },
  {
    id: "other-food-drinks",
    group: "food-drinks",
    icon: "circle-ellipsis",
  },
  {
    id: "ride-sharing",
    group: "transport",
    icon: "car",
  },
  {
    id: "public-transit",
    group: "transport",
    icon: "train-front",
  },
  { id: "gas", group: "transport", icon: "fuel" },
  {
    id: "parking",
    group: "transport",
    icon: "square-parking",
  },
  {
    id: "taxi",
    group: "transport",
    icon: "car-taxi-front",
  },
  {
    id: "other-transport",
    group: "transport",
    icon: "circle-ellipsis",
  },
  { id: "clothes", group: "shopping", icon: "shirt" },
  {
    id: "electronics",
    group: "shopping",
    icon: "smartphone",
  },
  {
    id: "home-goods",
    group: "shopping",
    icon: "lamp",
  },
  {
    id: "other-shopping",
    group: "shopping",
    icon: "circle-ellipsis",
  },
  {
    id: "movies",
    group: "entertainment",
    icon: "clapperboard",
  },
  {
    id: "games",
    group: "entertainment",
    icon: "gamepad-2",
  },
  {
    id: "sports",
    group: "entertainment",
    icon: "dumbbell",
  },
  {
    id: "events",
    group: "entertainment",
    icon: "ticket",
  },
  { id: "music", group: "entertainment", icon: "music" },
  {
    id: "other-entertainment",
    group: "entertainment",
    icon: "circle-ellipsis",
  },
  { id: "rent", group: "housing", icon: "house" },
  {
    id: "maintenance",
    group: "housing",
    icon: "wrench",
  },
  {
    id: "furniture",
    group: "housing",
    icon: "armchair",
  },
  {
    id: "other-housing",
    group: "housing",
    icon: "circle-ellipsis",
  },
  { id: "electric", group: "utilities", icon: "zap" },
  { id: "water", group: "utilities", icon: "droplets" },
  { id: "internet", group: "utilities", icon: "wifi" },
  { id: "phone", group: "utilities", icon: "phone" },
  {
    id: "other-utilities",
    group: "utilities",
    icon: "circle-ellipsis",
  },
  {
    id: "doctor",
    group: "health",
    icon: "stethoscope",
  },
  { id: "pharmacy", group: "health", icon: "pill" },
  { id: "gym", group: "health", icon: "dumbbell" },
  {
    id: "other-health",
    group: "health",
    icon: "circle-ellipsis",
  },
  { id: "hotel", group: "travel", icon: "bed" },
  { id: "flight", group: "travel", icon: "plane" },
  {
    id: "activities",
    group: "travel",
    icon: "map-pin",
  },
  {
    id: "other-travel",
    group: "travel",
    icon: "circle-ellipsis",
  },
  {
    id: "streaming",
    group: "subscriptions",
    icon: "tv",
  },
  {
    id: "software",
    group: "subscriptions",
    icon: "app-window",
  },
  {
    id: "membership",
    group: "subscriptions",
    icon: "id-card",
  },
  {
    id: "other-subscriptions",
    group: "subscriptions",
    icon: "circle-ellipsis",
  },
  {
    id: "courses",
    group: "education",
    icon: "graduation-cap",
  },
  { id: "books", group: "education", icon: "book-open" },
  {
    id: "other-education",
    group: "education",
    icon: "circle-ellipsis",
  },
  { id: "gift", group: "gifts", icon: "gift" },
  {
    id: "donation",
    group: "gifts",
    icon: "heart-handshake",
  },
  {
    id: "other-gifts",
    group: "gifts",
    icon: "circle-ellipsis",
  },
  { id: "other", group: "other", icon: "circle-question-mark" },
] as const satisfies readonly {
  id: string;
  group: ExpenseCategoryGroup;
  icon: CategoryIcon;
}[];

export type ExpenseSubcategoryId =
  (typeof subcategoryDefinitions)[number]["id"];

export const expenseSubcategories = subcategoryDefinitions;

const firstSubId = subcategoryDefinitions[0].id;
const restSubIds = subcategoryDefinitions.slice(1).map((s) => s.id);
export const expenseSubcategoryIdSchema = z.enum([firstSubId, ...restSubIds]);

export const expenseSubcategoryKeySchema = z.string().min(1).max(100);

export const AI_AUTO_DETECT = "ai-auto-detect";

export const expenseCategoryGroupIcons: Record<
  ExpenseCategoryGroup,
  CategoryIcon
> = {
  "food-drinks": "utensils",
  transport: "car",
  shopping: "shirt",
  entertainment: "clapperboard",
  housing: "house",
  utilities: "zap",
  health: "stethoscope",
  travel: "bed",
  subscriptions: "tv",
  education: "graduation-cap",
  gifts: "gift",
  other: "circle-question-mark",
};

const subcategoryRecord: Record<string, (typeof expenseSubcategories)[number]> =
  Object.fromEntries(expenseSubcategories.map((s) => [s.id, s]));

const subcategoryIdSet = new Set<string>(expenseSubcategories.map((s) => s.id));

const categoryGroupSet = new Set<string>(expenseCategoryGroups);

const noParents: ReadonlyMap<string, string> = new Map();

export function getSubcategoryGroup(
  subcategory: string | undefined,
  parents = noParents,
): string {
  if (subcategory === undefined) return "other";
  if (isCustomCategoryKey(subcategory))
    return parents.get(subcategory) ?? subcategory;
  return subcategoryRecord[subcategory]?.group ?? "other";
}

export const subcategoriesOf = (group: string, parents = noParents) => [
  ...(isCustomCategoryKey(group)
    ? [group]
    : expenseSubcategories
        .filter((subcategory) => subcategory.group === group)
        .map((subcategory): string => subcategory.id)),
  ...[...parents]
    .filter(([, parent]) => parent === group)
    .map(([subcategory]) => subcategory),
];

export function isExpenseSubcategoryId(
  value: string,
): value is ExpenseSubcategoryId {
  return subcategoryIdSet.has(value);
}

export function isExpenseCategoryGroup(
  value: string,
): value is ExpenseCategoryGroup {
  return categoryGroupSet.has(value);
}
