import { describe, expect, it } from "vitest";

import type { ShoppingListItem } from "./shopping-list";
import type { Tick } from "./shopping-order";
import { categoryIds } from "./categories";
import {
  itemsByCategory,
  learnedOrder,
  newItemsSince,
  shopStartedAt,
  trustedTickTime,
} from "./shopping-order";

const ANNA = 1;
const TOM = 2;
const LATER = new Date("2026-12-31T12:00:00Z");

const shop = (
  day: string,
  memberId: number | null,
  categories: string[],
  start = "10:00",
): Tick[] =>
  categories.map((categoryId, minute) => ({
    completedByGroupMemberId: memberId,
    categoryId,
    completedAt: new Date(Date.parse(`${day}T${start}:00Z`) + minute * 60_000),
  }));

const order = (start: readonly string[], ...shops: Tick[][]) =>
  learnedOrder(start, shops.flat(), ANNA, LATER).categoryOrder;

const shelves = ["produce", "meat", "dairy", "bakery", "frozen", "other"];
const rewe = ["bakery", "produce", "meat", "frozen", "dairy"];
const aldi = ["dairy", "frozen", "bakery", "meat", "produce"];

describe("learnedOrder", () => {
  it("starts with the usual order before the first shop", () => {
    expect(learnedOrder(categoryIds, [], ANNA, LATER)).toEqual({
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
    expect(learnedOrder(shelves, first, ANNA, LATER)).toEqual({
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
    expect(learnedOrder(shelves, topUp, ANNA, LATER)).toEqual({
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
    expect(learnedOrder(shelves, once, ANNA, LATER)).toEqual({
      categoryOrder: shelves,
      learnedFrom: null,
    });
    const twice = [...once, ...shop("2026-12-02", TOM, aldi)];
    expect(learnedOrder(shelves, twice, ANNA, LATER)).toEqual({
      categoryOrder: [...aldi, "other"],
      learnedFrom: "household",
    });
    const own = [...twice, ...shop("2026-12-03", ANNA, rewe)];
    expect(learnedOrder(shelves, own, ANNA, LATER)).toEqual({
      categoryOrder: [...rewe, "other"],
      learnedFrom: "you",
    });
  });

  it("lets two people with one shop each in opposite order keep their own", () => {
    const ticks = [
      ...shop("2026-12-01", ANNA, rewe),
      ...shop("2026-12-01", TOM, [...rewe].reverse()),
    ];
    expect(learnedOrder(shelves, ticks, ANNA, LATER)).toEqual({
      categoryOrder: [...rewe, "other"],
      learnedFrom: "you",
    });
    expect(learnedOrder(shelves, ticks, TOM, LATER)).toEqual({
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
    expect(
      learnedOrder(start, [...flat, ...yours].flat(), ANNA, LATER),
    ).toEqual({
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
      LATER,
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

  it("starts a new shop after an hour without a tick", () => {
    const trip = (start: string, categories: string[]) =>
      shop("2026-12-01", ANNA, categories, start);
    const oneLongTrip = [
      ...trip("10:00", ["frozen"]),
      ...trip("10:50", ["dairy"]),
      ...trip("11:45", ["produce"]),
    ];
    expect(order(shelves, oneLongTrip)[0]).toBe("frozen");
    const twoErrands = [
      ...trip("10:00", ["frozen", "dairy"]),
      ...trip("18:00", ["produce", "meat"]),
    ];
    expect(order(shelves, twoErrands)).toEqual(shelves);
  });

  it("doesn't change the order while the shop is still going", () => {
    const ticks = shop("2026-12-01", ANNA, rewe);
    const at = (time: string) =>
      learnedOrder(shelves, ticks, ANNA, new Date(`2026-12-01T${time}:00Z`))
        .learnedFrom;
    expect(at("10:30")).toBeNull();
    expect(at("11:30")).toBe("you");
  });

  it("ignores a list that was ticked all at once", () => {
    const atHome = shop("2026-12-01", ANNA, rewe).map((tick, second) => ({
      ...tick,
      completedAt: new Date(Date.parse("2026-12-01T20:00:00Z") + second * 1000),
    }));
    expect(order(shelves, atHome)).toEqual(shelves);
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

const at = (time: string) => new Date(`2026-12-31T${time}:00Z`);

describe("shopStartedAt", () => {
  const ticked = (...times: string[]) =>
    times.map((time) => ({ completedAt: at(time) }));

  it("goes back to the first tick without an hour's pause in between", () => {
    const ticks = ticked("09:00", "17:05", "16:20", "15:30");
    expect(shopStartedAt(ticks, at("18:00"))).toEqual(at("15:30"));
  });

  it("starts now when nobody has ticked anything for an hour", () => {
    expect(shopStartedAt(ticked("15:00"), at("16:30"))).toEqual(at("16:30"));
    expect(shopStartedAt([{ completedAt: null }], at("16:30"))).toEqual(
      at("16:30"),
    );
  });

  it("keeps what you tick while the list stays open for hours", () => {
    const ticks = ticked("15:50", "16:10", "19:00");
    expect(shopStartedAt(ticks, at("16:00"))).toEqual(at("15:50"));
  });
});

describe("newItemsSince", () => {
  const look = { leftAt: at("12:00"), newSince: at("08:00") };

  it("marks what arrived since you left the list", () => {
    expect(newItemsSince(look, at("18:00"))).toEqual(at("12:00"));
  });

  it("keeps the marks when you come back within an hour", () => {
    expect(newItemsSince(look, at("12:20"))).toEqual(at("08:00"));
  });

  it("marks nothing old on the first visit", () => {
    expect(newItemsSince(undefined, at("18:00"))).toEqual(at("18:00"));
  });
});

describe("trustedTickTime", () => {
  const now = new Date("2026-12-31T08:00:00Z");
  const lastWeek = new Date("2026-12-24T08:00:00Z");
  const lastNight = new Date("2026-12-30T19:00:00Z");

  it("takes the time of the tap when a phone syncs the next morning", () => {
    expect(trustedTickTime(lastNight, lastWeek, now)).toBe(lastNight);
  });

  it("falls back to now without a time or with a wrong clock", () => {
    const tomorrow = new Date("2027-01-01T00:00:00Z");
    expect(trustedTickTime(undefined, lastWeek, now)).toBe(now);
    expect(trustedTickTime(tomorrow, lastWeek, now)).toBe(now);
    expect(trustedTickTime(new Date(0), lastWeek, now)).toBe(now);
  });

  it("never books a tick before the item was there", () => {
    expect(trustedTickTime(lastNight, now, now)).toBe(now);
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

  it("parks an item under Other until its category is known", () => {
    const sections = itemsByCategory(
      [item(1, "ai-auto-select"), item(2, "dairy")],
      shelves,
    );
    expect(sections.map(({ categoryId }) => categoryId)).toEqual([
      "dairy",
      "other",
    ]);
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
