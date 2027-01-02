import { z } from "zod/v4";

import type { ShoppingListItem } from "./shopping-list";

const HOUR_MS = 60 * 60 * 1000;
const SHOP_ENDS_AFTER_MS = HOUR_MS;
const SHORTEST_SHOP_MS = 60 * 1000;
const LATEST_SYNC_MS = 48 * HOUR_MS;
const CATEGORIES_IN_A_SHOP = 3;
const LATEST_SHOPS = 20;
const VOTES_PER_PAIR = 5;
const SHOPS_BY_FLATMATES = 2;

export const shoppingOrderSchema = z.object({
  categoryOrder: z.array(z.string()),
  learnedFrom: z.enum(["you", "household"]).nullable(),
});
export type ShoppingOrder = z.infer<typeof shoppingOrderSchema>;

export type Tick = Pick<
  ShoppingListItem,
  "categoryId" | "completedByGroupMemberId"
> & { completedAt: Date };

export const trustedTickTime = (tickedAt: Date | undefined, now: Date) => {
  if (!tickedAt) return now;
  const age = now.getTime() - tickedAt.getTime();
  return age >= 0 && age <= LATEST_SYNC_MS ? tickedAt : now;
};

const isSameShop = (earlier: Date, later: Date) =>
  later.getTime() - earlier.getTime() <= SHOP_ENDS_AFTER_MS;

const learnableCategories = (ticks: readonly Pick<Tick, "categoryId">[]) => [
  ...new Set(
    ticks
      .map(({ categoryId }) => categoryId)
      .filter((categoryId) => categoryId !== "other"),
  ),
];

export const teachesOrder = (ticks: readonly Pick<Tick, "categoryId">[]) =>
  learnableCategories(ticks).length >= CATEGORIES_IN_A_SHOP;

const byTime = (a: Tick, b: Tick) =>
  a.completedAt.getTime() - b.completedAt.getTime();

const shopsOf = (ticks: readonly Tick[]) => {
  const shops: [Tick, ...Tick[]][] = [];
  const latestShops = new Map<number | null, [Tick, ...Tick[]]>();
  for (const tick of [...ticks].sort(byTime)) {
    const latest = latestShops.get(tick.completedByGroupMemberId);
    const previous = latest?.at(-1);
    if (
      latest &&
      previous &&
      isSameShop(previous.completedAt, tick.completedAt)
    )
      latest.push(tick);
    else {
      const shop: [Tick, ...Tick[]] = [tick];
      latestShops.set(tick.completedByGroupMemberId, shop);
      shops.push(shop);
    }
  }
  return shops;
};

const walksOf = (ticks: readonly Tick[], now: Date) =>
  shopsOf(ticks)
    .filter((shop) => {
      const start = shop[0].completedAt;
      const end = shop.at(-1)?.completedAt ?? start;
      const isTickedAtOnce = end.getTime() - start.getTime() < SHORTEST_SHOP_MS;
      return !isTickedAtOnce && !isSameShop(end, now) && teachesOrder(shop);
    })
    .map(learnableCategories)
    .slice(-LATEST_SHOPS);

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
  now: Date,
): ShoppingOrder => {
  const isYours = (tick: Tick) => tick.completedByGroupMemberId === memberId;
  const own = walksOf(ticks.filter(isYours), now);
  const others = walksOf(
    ticks.filter((tick) => !isYours(tick)),
    now,
  );
  const isHouseholdKnown = others.length >= SHOPS_BY_FLATMATES;
  const household = isHouseholdKnown
    ? usualOrder(startingOrder, others)
    : [...startingOrder];
  if (own.length > 0)
    return { categoryOrder: usualOrder(household, own), learnedFrom: "you" };
  return {
    categoryOrder: household,
    learnedFrom: isHouseholdKnown ? "household" : null,
  };
};

export const shopStartedAt = (
  items: readonly Pick<ShoppingListItem, "completedAt">[],
  openedAt: Date,
) =>
  items
    .flatMap(({ completedAt }) =>
      completedAt && completedAt <= openedAt ? [completedAt] : [],
    )
    .sort((a, b) => b.getTime() - a.getTime())
    .reduce(
      (start, tick) => (isSameShop(tick, start) ? tick : start),
      openedAt,
    );

export const itemsByCategory = <T extends ShoppingListItem>(
  items: readonly T[],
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

export const lastLookSchema = z.object({
  leftAt: z.coerce.date(),
  newSince: z.coerce.date(),
});
export type LastLook = z.infer<typeof lastLookSchema>;

export const newItemsSince = (look: LastLook | undefined, openedAt: Date) => {
  if (!look) return openedAt;
  return isSameShop(look.leftAt, openedAt) ? look.newSince : look.leftAt;
};
