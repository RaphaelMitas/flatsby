import { describe, expect, it, vi } from "vitest";

import type { ShoppingListItem } from "./shopping-list";
import type { Tick } from "./shopping-order";
import { categoryIds } from "./categories";
import {
  isShopOver,
  itemsByCategory,
  learnedOrder,
  trustedTickTime,
} from "./shopping-order";

const ANNA = 1;
const TOM = 2;

const shop = (
  day: string,
  memberId: number | null,
  categories: string[],
  start = "10:00",
): Tick[] =>
  categories.map((categoryId, minute) => ({
    day,
    completedByGroupMemberId: memberId,
    categoryId,
    completedAt: new Date(Date.parse(`${day}T${start}:00Z`) + minute * 60_000),
  }));

const order = (start: readonly string[], ...shops: Tick[][]) =>
  learnedOrder(start, shops.flat(), ANNA).categoryOrder;

const shelves = ["produce", "meat", "dairy", "bakery", "frozen", "other"];
const rewe = ["bakery", "produce", "meat", "frozen", "dairy"];
const aldi = ["dairy", "frozen", "bakery", "meat", "produce"];

describe("learnedOrder", () => {
  it("starts with the usual order before the first shop", () => {
    expect(learnedOrder(categoryIds, [], ANNA)).toEqual({
      categoryOrder: [...categoryIds],
      learnedFrom: null,
    });
  });

  it("follows the first shop right away, by the first tick in each category", () => {
    const first = shop("2026-12-01", ANNA, [
      "bakery",
      "produce",
      "bakery",
      "meat",
      "frozen",
      "dairy",
      "produce",
    ]);
    expect(learnedOrder(shelves, first, ANNA)).toEqual({
      categoryOrder: [...rewe, "other"],
      learnedFrom: "you",
    });
  });

  it("leaves a category nobody ticked where it stood", () => {
    expect(
      order(shelves, shop("2026-12-01", ANNA, ["frozen", "dairy", "produce"])),
    ).toEqual(["frozen", "meat", "dairy", "bakery", "produce", "other"]);
  });

  it("learns nothing from fewer than three categories, Other not counted", () => {
    const topUp = shop("2026-12-01", ANNA, ["other", "frozen", "produce"]);
    expect(learnedOrder(shelves, topUp, ANNA)).toEqual({
      categoryOrder: shelves,
      learnedFrom: null,
    });
  });

  it("survives a shelf ticked again at the till", () => {
    const slipped = ["produce", "meat", "frozen", "dairy", "bakery"];
    expect(
      order(
        shelves,
        shop("2026-12-01", ANNA, rewe),
        shop("2026-12-08", ANNA, slipped),
      ),
    ).toEqual([...rewe, "other"]);
  });

  it("survives one trip to another shop", () => {
    expect(
      order(
        shelves,
        shop("2026-12-01", ANNA, rewe),
        shop("2026-12-08", ANNA, aldi),
      ),
    ).toEqual([...rewe, "other"]);
  });

  it("survives a week of short errands to the same shop", () => {
    const errands = [2, 3, 4, 5, 6, 7].map((day) =>
      shop(`2026-12-0${day}`, ANNA, ["bakery", "meat", "dairy"]),
    );
    expect(
      order(
        shelves,
        shop("2026-12-01", ANNA, rewe),
        shop("2026-12-01", ANNA, ["dairy", "bakery", "meat"], "18:00"),
        ...errands,
      ),
    ).toEqual([...rewe, "other"]);
  });

  it("survives an errand in an odd order", () => {
    expect(
      order(
        shelves,
        shop("2026-12-01", ANNA, rewe),
        shop("2026-12-02", ANNA, ["dairy", "frozen", "bakery"]),
      ),
    ).toEqual([...rewe, "other"]);
  });

  it("keeps your order when a flatmate shops somewhere else", () => {
    const toms = [8, 9, 10, 11, 12].map((day) =>
      shop(`2026-12-${day}`, TOM, aldi),
    );
    expect(
      order(
        shelves,
        shop("2026-12-01", ANNA, rewe),
        shop("2026-12-02", ANNA, rewe),
        ...toms,
      ),
    ).toEqual([...rewe, "other"]);
  });

  it("starts someone new with the household's order once flatmates shopped twice", () => {
    const once = shop("2026-12-01", TOM, aldi);
    expect(learnedOrder(shelves, once, ANNA)).toEqual({
      categoryOrder: shelves,
      learnedFrom: null,
    });
    const twice = [...once, ...shop("2026-12-02", TOM, aldi)];
    expect(learnedOrder(shelves, twice, ANNA)).toEqual({
      categoryOrder: [...aldi, "other"],
      learnedFrom: "household",
    });
    const own = [...twice, ...shop("2026-12-03", ANNA, rewe)];
    expect(learnedOrder(shelves, own, ANNA)).toEqual({
      categoryOrder: [...rewe, "other"],
      learnedFrom: "you",
    });
  });

  it("lets two people with one shop each in opposite order keep their own", () => {
    const ticks = [
      ...shop("2026-12-01", ANNA, rewe),
      ...shop("2026-12-01", TOM, [...rewe].reverse()),
    ];
    expect(learnedOrder(shelves, ticks, ANNA)).toEqual({
      categoryOrder: [...rewe, "other"],
      learnedFrom: "you",
    });
    expect(learnedOrder(shelves, ticks, TOM)).toEqual({
      categoryOrder: [...[...rewe].reverse(), "other"],
      learnedFrom: "you",
    });
  });

  it("follows your own shops even if the household also buys what you never do", () => {
    const household = [
      "produce",
      "meat",
      "dairy",
      "bakery",
      "snacks",
      "frozen",
    ];
    const flat = [1, 2, 3, 4, 5].map((day) =>
      shop(`2026-12-0${day}`, TOM, household),
    );
    const yours = [
      shop("2026-12-08", ANNA, [
        "frozen",
        "bakery",
        "dairy",
        "meat",
        "produce",
      ]),
      shop("2026-12-09", ANNA, ["frozen", "bakery", "dairy", "produce"]),
    ];
    const start = [...household, "other"];
    expect(learnedOrder(start, [...flat, ...yours].flat(), ANNA)).toEqual({
      categoryOrder: [
        "frozen",
        "bakery",
        "dairy",
        "meat",
        "snacks",
        "produce",
        "other",
      ],
      learnedFrom: "you",
    });
  });

  it("still finds an order when your own shops contradict each other in a circle", () => {
    const { categoryOrder } = learnedOrder(
      ["a", "b", "c", "d", "e"],
      [
        shop("2026-12-01", ANNA, ["e", "a", "b"]),
        shop("2026-12-02", ANNA, ["e", "b", "c"]),
        shop("2026-12-03", ANNA, ["e", "c", "a"]),
        shop("2026-12-04", ANNA, ["a", "b", "d"]),
      ].flat(),
      ANNA,
    );
    expect(categoryOrder[0]).toBe("e");
    expect(categoryOrder.at(-1)).toBe("d");
  });

  it("moves with you when you change shops for good", () => {
    const before = [1, 2, 3, 4, 5].map((day) =>
      shop(`2026-12-0${day}`, ANNA, rewe),
    );
    const after = [6, 7, 8].map((day) => shop(`2026-12-0${day}`, ANNA, aldi));
    expect(order(shelves, ...before, ...after.slice(0, 2))).toEqual([
      ...rewe,
      "other",
    ]);
    expect(order(shelves, ...before, ...after)).toEqual([...aldi, "other"]);
  });

  it("changes nothing when the list is ticked from top to bottom at home", () => {
    expect(order(shelves, shop("2026-12-01", ANNA, shelves))).toEqual(shelves);
  });

  it("doesn't mix up two people who split the shop between them", () => {
    const store = ["a", "b", "c", "d", "e", "f"];
    expect(
      order(
        store,
        shop("2026-12-01", ANNA, ["a", "b", "c"], "10:00"),
        shop("2026-12-01", TOM, ["d", "e", "f"], "10:00"),
      ),
    ).toEqual(store);
  });

  it("moves a custom category like any other", () => {
    const custom = "custom-3f9a1c2e";
    expect(
      order(
        ["produce", "dairy", custom, "other"],
        shop("2026-12-01", ANNA, [custom, "produce", "dairy"]),
      ),
    ).toEqual([custom, "produce", "dairy", "other"]);
  });

  it("compares every pair of categories once, however many shops there were", () => {
    const keys = Array.from({ length: 60 }, (_, index) => `custom-${index}`);
    const shops = Array.from({ length: 30 }, (_, day) =>
      shop(
        new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10),
        ANNA,
        keys,
      ),
    );
    const comparisons = vi.spyOn(Math, "sign");
    order(keys, ...shops);
    expect(comparisons.mock.calls.length).toBeLessThanOrEqual(60 * 60 * 5 * 2);
    comparisons.mockRestore();
  });

  it("finds the whole store from partial shops, whatever order the rows come in", () => {
    const store = ["h", "c", "f", "a", "j", "d", "b", "i", "e", "g"];
    const days = Array.from({ length: 40 }, (_, day) =>
      shop(
        new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10),
        day % 2 ? ANNA : TOM,
        store.filter((_key, i) => Math.abs(Math.sin(day * 31 + i * 17)) > 0.6),
      ),
    );
    expect(order([...store].sort(), ...days.reverse())).toEqual(store);
  });
});

describe("isShopOver", () => {
  const now = new Date("2026-12-31T18:00:00Z");
  const tickedAt = (time: string) =>
    item(1, "dairy", {
      completed: true,
      completedAt: new Date(`2026-12-31T${time}:00Z`),
    });

  it("waits until nobody has ticked anything for an hour", () => {
    expect(isShopOver([tickedAt("15:00"), tickedAt("17:30")], now)).toBe(false);
    expect(isShopOver([tickedAt("15:00"), tickedAt("16:30")], now)).toBe(true);
  });
});

describe("trustedTickTime", () => {
  const now = new Date("2026-12-31T08:00:00Z");
  const lastNight = new Date("2026-12-30T19:00:00Z");

  it("takes the time of the tap when a phone syncs the next morning", () => {
    expect(trustedTickTime(lastNight, now)).toBe(lastNight);
  });

  it("falls back to now without a time or with a wrong clock", () => {
    expect(trustedTickTime(undefined, now)).toBe(now);
    expect(trustedTickTime(new Date("2027-01-01T00:00:00Z"), now)).toBe(now);
    expect(trustedTickTime(new Date("2020-01-01T00:00:00Z"), now)).toBe(now);
  });
});

const item = (
  id: number,
  categoryId: string,
  overrides: Partial<ShoppingListItem> = {},
): ShoppingListItem => ({
  id,
  name: `Item ${id}`,
  categoryId,
  createdAt: new Date(id * 1000),
  completed: false,
  createdByGroupMemberId: ANNA,
  completedByGroupMemberId: null,
  completedAt: null,
  claimedByGroupMemberId: null,
  ...overrides,
});

describe("itemsByCategory", () => {
  it("shows only categories with items, new ones at the end of their category", () => {
    const sections = itemsByCategory(
      [item(3, "dairy"), item(1, "dairy"), item(2, "bakery")],
      shelves,
    );
    expect(
      sections.map(({ categoryId, items }) => [
        categoryId,
        items.map(({ id }) => id),
      ]),
    ).toEqual([
      ["dairy", [1, 3]],
      ["bakery", [2]],
    ]);
  });

  it("leaves a ticked item in its place", () => {
    const ids = (items: ShoppingListItem[]) =>
      itemsByCategory(items, shelves).flatMap((section) =>
        section.items.map(({ id }) => id),
      );
    const before = [item(1, "dairy"), item(2, "dairy"), item(3, "bakery")];
    const after = before.map((one) =>
      one.id === 1 ? { ...one, completed: true, completedAt: new Date() } : one,
    );
    expect(ids(after)).toEqual(ids(before));
  });

  it("keeps items of a category a flatmate has just created, at the end", () => {
    const sections = itemsByCategory(
      [item(2, "custom-3f9a1c2e"), item(1, "dairy")],
      shelves,
    );
    expect(sections.map(({ categoryId }) => categoryId)).toEqual([
      "dairy",
      "custom-3f9a1c2e",
    ]);
  });
});
