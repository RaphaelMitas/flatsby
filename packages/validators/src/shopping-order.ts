import { z } from "zod/v4";

import type { ShoppingListItem } from "./shopping-list";
import { boughtThingSchema } from "./bought-before";
import { DEFAULT_TIME_ZONE, ianaTimeZoneSchema } from "./calendar";
import { storedShoppingListItemSchema } from "./shopping-list";

export const CATEGORIES_IN_A_SHOP = 3;
const LATEST_SHOPS = 20;
const VOTES_PER_PAIR = 5;
const SHOPS_BY_FLATMATES = 2;
const LATEST_SYNC_MS = 2 * 24 * 60 * 60 * 1000;

export const trustedTickTime = (tickedAt: Date | undefined, now: Date) => {
  if (!tickedAt) return now;
  const age = now.getTime() - tickedAt.getTime();
  return age >= 0 && age <= LATEST_SYNC_MS ? tickedAt : now;
};

export const shoppingListByCategoryInputSchema = z.object({
  groupId: z.number(),
  shoppingListId: z.number(),
  timeZone: ianaTimeZoneSchema.catch(DEFAULT_TIME_ZONE),
});

export const shoppingListByCategorySchema = z.object({
  items: z.array(storedShoppingListItemSchema),
  categoryOrder: z.array(z.string()),
  learnedFrom: z.enum(["you", "household"]).nullable(),
  bought: z.array(boughtThingSchema),
});
export type ShoppingListByCategory = z.infer<
  typeof shoppingListByCategorySchema
>;

export type Tick = Pick<
  ShoppingListItem,
  "categoryId" | "completedAt" | "completedByGroupMemberId"
> & { day: string };

const shopsOf = (ticks: readonly Tick[]) => {
  const shops = new Map<string, Set<string>>();
  const inOrder = [...ticks].sort(
    (a, b) => Number(a.completedAt) - Number(b.completedAt),
  );
  for (const { day, completedByGroupMemberId, categoryId } of inOrder) {
    if (categoryId === "other") continue;
    const key = `${day} ${completedByGroupMemberId}`;
    shops.set(key, (shops.get(key) ?? new Set()).add(categoryId));
  }
  return [...shops.values()]
    .map((categories) => [...categories])
    .filter((categories) => categories.length >= CATEGORIES_IN_A_SHOP)
    .slice(-LATEST_SHOPS);
};

const usuallyFirst = (a: string, b: string, shops: readonly string[][]) => {
  const votes = shops
    .filter((shop) => shop.includes(a) && shop.includes(b))
    .slice(-VOTES_PER_PAIR)
    .map((shop) => Math.sign(shop.indexOf(b) - shop.indexOf(a)));
  const sum = votes.reduce((total, vote) => total + vote, 0);
  return (sum || (votes[0] ?? 0)) > 0;
};

const usualOrder = (
  startingOrder: readonly string[],
  shops: readonly string[][],
) => {
  const walked = new Set(shops.flat());
  const left = new Map(
    startingOrder
      .filter((key) => walked.has(key))
      .map((key, _index, keys) => [
        key,
        new Set(keys.filter((other) => usuallyFirst(other, key, shops))),
      ]),
  );
  return startingOrder.map((key) => {
    if (!walked.has(key)) return key;
    const [next] = [...left].reduce((first, other) =>
      other[1].size < first[1].size ? other : first,
    );
    left.delete(next);
    for (const earlier of left.values()) earlier.delete(next);
    return next;
  });
};

export const learnedOrder = (
  startingOrder: readonly string[],
  ticks: readonly Tick[],
  memberId: number,
): Pick<ShoppingListByCategory, "categoryOrder" | "learnedFrom"> => {
  const isYours = (tick: Tick) => tick.completedByGroupMemberId === memberId;
  const own = shopsOf(ticks.filter(isYours));
  const others = shopsOf(ticks.filter((tick) => !isYours(tick)));
  const isHouseholdKnown = others.length >= SHOPS_BY_FLATMATES;
  const household = isHouseholdKnown
    ? usualOrder(startingOrder, others)
    : startingOrder;
  if (own.length > 0)
    return { categoryOrder: usualOrder(household, own), learnedFrom: "you" };
  return {
    categoryOrder: [...household],
    learnedFrom: isHouseholdKnown ? "household" : null,
  };
};

const SHOP_IS_OVER_MS = 60 * 60 * 1000;

export const isShopOver = (items: readonly ShoppingListItem[], now: Date) =>
  items.every(
    ({ completedAt }) => now.getTime() - Number(completedAt) > SHOP_IS_OVER_MS,
  );

export const itemsByCategory = (
  items: readonly ShoppingListItem[],
  categoryOrder: readonly string[],
) =>
  [...new Set([...categoryOrder, ...items.map((item) => item.categoryId)])]
    .map((categoryId) => ({
      categoryId,
      items: items
        .filter((item) => item.categoryId === categoryId)
        .sort(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id,
        ),
    }))
    .filter((section) => section.items.length > 0);
