import { describe, expect, it } from "vitest";

import type { ShoppingListItem as Thing } from "./shopping-list";
import {
  boughtBefore,
  matchingThings,
  staplesFirst,
  thatFit,
  thingsIn,
} from "./bought-before";

const day = (date: number) => new Date(2026, 11, date);

const item = (
  id: number,
  name: string,
  overrides: Partial<Thing> = {},
): Thing => ({
  id,
  name,
  categoryId: "other",
  createdAt: day(id),
  completed: false,
  createdByGroupMemberId: 1,
  completedByGroupMemberId: null,
  completedAt: null,
  claimedByGroupMemberId: null,
  ...overrides,
});

const bought = (id: number, name: string, date: number, timesBought = 1) => ({
  ...item(id, name, { completed: true, completedAt: day(date) }),
  timesBought,
});

const names = (things: { name: string }[]) => things.map(({ name }) => name);

describe("staplesFirst", () => {
  it("shows each thing once with its latest purchase, most often first", () => {
    const purchases = [
      item(5, "Batteries", { completedAt: day(20) }),
      item(4, "milk", { completedAt: day(12) }),
      item(3, "Milk ", { completedAt: day(5) }),
    ];
    expect(
      staplesFirst(purchases).map(({ id, timesBought }) => [id, timesBought]),
    ).toEqual([
      [4, 2],
      [5, 1],
    ]);
  });
});

describe("boughtBefore", () => {
  const milk = bought(2, "milk", 12, 9);
  const eggs = bought(4, "Eggs", 10, 5);

  it("leaves out what already stands on the list, open or ticked today", () => {
    const items = [item(1, "Milk ")];
    expect(names(boughtBefore([milk, eggs], items, new Set()))).toEqual([
      "Eggs",
    ]);
  });

  it("shows one row when a thing is renamed to a name that exists", () => {
    const renamed = bought(7, "Milk", 3, 2);
    expect(boughtBefore([milk, eggs, renamed], [], new Set())).toHaveLength(2);
  });

  it("keeps a row in its place after it was put back", () => {
    const items = [item(9, "Milk")];
    expect(names(boughtBefore([milk, eggs], items, new Set(["milk"])))).toEqual(
      ["milk", "Eggs"],
    );
  });
});

describe("matchingThings", () => {
  const eggs = bought(3, "Eier", 2);

  it("ranks matches by how well they fit, open or not", () => {
    expect(
      names(
        matchingThings(
          [bought(2, "Bio Eier", 20, 9), eggs],
          [item(1, "Reis")],
          new Set(),
          "ei",
        ),
      ),
    ).toEqual(["Eier", "Bio Eier", "Reis"]);
  });

  it("moves nothing when a match is put back", () => {
    const shown = (items: Thing[], putBack: string[]) =>
      matchingThings([eggs], items, new Set(putBack), "ei").map(({ id }) => id);
    const rice = item(1, "Reis");
    expect(shown([rice], [])).toEqual([3, 1]);
    expect(shown([rice, item(9, "Eier")], ["eier"])).toEqual([3, 1]);
  });
});

describe("thingsIn", () => {
  it("reads one thing per line, without list markers, blanks and doubles", () => {
    expect(
      thingsIn("- Milk\n\n• Eggs\r\n[ ] Bread\n- [x] Rice\n1. Salt\n milk "),
    ).toEqual(["Milk", "Eggs", "Bread", "Rice", "Salt"]);
  });

  it("ignores lines that hold only a marker", () => {
    expect(thingsIn("***\n-\n•\n1.\n[ ]\n🍕")).toEqual(["🍕"]);
  });

  it("leaves a line that is too long behind, and the rest goes through", () => {
    const long =
      "Waschmittel für Buntwäsche, das günstige von dm, nicht das andere";
    expect(thatFit(thingsIn(`Milk\n${long}\nEggs`))).toEqual(["Milk", "Eggs"]);
    expect(thatFit(Array.from({ length: 60 }, (_, i) => `${i}`))).toHaveLength(
      50,
    );
  });

  it("leaves commas, amounts and dashes inside a line alone", () => {
    expect(thingsIn("Salt, coarse\n2 Milk\nCoca-Cola\n1.5 l Water")).toEqual([
      "Salt, coarse",
      "2 Milk",
      "Coca-Cola",
      "1.5 l Water",
    ]);
  });
});
