import { describe, expect, it } from "vitest";

import type { PastExpense } from "./usual-names";
import { matchingNames, startsWithName, usualNames } from "./usual-names";

const past = (
  description: string,
  overrides: Partial<PastExpense> = {},
): PastExpense => ({
  description,
  subcategory: "groceries",
  amountInCents: 1000,
  currency: "EUR",
  splitMethod: "equal",
  paidByGroupMemberId: 1,
  expenseSplits: [],
  ...overrides,
});

const percent = (...values: [number, number][]): Partial<PastExpense> => ({
  splitMethod: "percentage",
  expenseSplits: values.map(([groupMemberId, percentage]) => ({
    groupMemberId,
    amountInCents: 10,
    percentage,
  })),
});

const splitOf = (overrides: Partial<PastExpense>) =>
  usualNames([past("Strom", overrides)], [1, 2, 3], 1)[0]?.split;

describe("usualNames", () => {
  it("lists each name once, the most used first, as last written", () => {
    const names = usualNames(
      [
        past("Kino", { subcategory: "other" }),
        past("REWE", { subcategory: "pharmacy" }),
        past("Rewe "),
        past(""),
        past("x".repeat(41)),
      ],
      [1],
      1,
    );
    expect(names.map((n) => [n.name, n.subcategory])).toEqual([
      ["REWE", "pharmacy"],
      ["Kino", undefined],
    ]);
  });

  it.each([
    ["Strom Januar", "Strom"],
    ["Strom Feb 2027", "Strom"],
    ["Strom Sept. 2026", "Strom"],
    ["Strom März", "Strom"],
    ["Strom dez", "Strom"],
    ["Miete 12/2026", "Miete"],
    ["Miete 1.2027", "Miete"],
    ["Power December", "Power"],
    ["Rent Oct 2026", "Rent"],
    ["Kino Maier", "Kino Maier"],
    ["Steuer 2026", "Steuer 2026"],
    ["Mai", "Mai"],
    ["January 2027", "January 2027"],
  ])("remembers %s as %s", (written, name) => {
    expect(usualNames([past(written)], [1], 1)[0]?.name).toBe(name);
  });

  it("offers a monthly bill once, with its last uneven split", () => {
    const names = usualNames(
      [
        past("Strom Februar", { amountInCents: 7610 }),
        past("Strom Januar", percent([1, 6000], [2, 4000])),
        past("Rewe"),
        past("strom"),
      ],
      [1, 2],
      1,
    );
    expect(names.map((n) => n.name)).toEqual(["Strom", "Rewe"]);
    expect(names[0]).toMatchObject({
      amountInCents: 7610,
      split: { splitMethod: "percentage" },
    });
  });

  it("leaves out expenses I neither paid nor shared", () => {
    const present = (people: Partial<PastExpense>) =>
      usualNames([past("Geschenk", people)], [1, 2], 1).length;
    const onlyAnna = percent([2, 10000]);
    expect(present({ ...onlyAnna, paidByGroupMemberId: 2 })).toBe(0);
    expect(present({ ...onlyAnna, paidByGroupMemberId: 1 })).toBe(1);
    expect(
      present({ ...percent([1, 5000], [2, 5000]), paidByGroupMemberId: 2 }),
    ).toBe(1);
  });

  it("remembers an uneven split by percentages or shares", () => {
    expect(splitOf(percent([1, 6000], [2, 4000]))).toEqual({
      splitMethod: "percentage",
      splits: [
        { groupMemberId: 1, amountInCents: 0, percentage: 6000 },
        { groupMemberId: 2, amountInCents: 0, percentage: 4000 },
      ],
    });
  });

  it("keeps the last uneven split when a later one was half and half", () => {
    const uneven = percent([1, 6000], [2, 4000]);
    const names = usualNames(
      [past("Strom"), past("strom", uneven), past("Strom")],
      [1, 2],
      1,
    );
    expect(names[0]?.split?.splitMethod).toBe("percentage");
  });

  it.each([
    ["an equal split", { splitMethod: "equal" }],
    ["fixed amounts", { splitMethod: "custom" }],
    ["half and half", percent([1, 5000], [2, 5000])],
    ["even thirds", percent([1, 3334], [2, 3333], [3, 3333])],
    ["only one person", percent([2, 10000])],
    ["a split without me", percent([2, 6000], [3, 4000])],
    ["somebody who left", percent([1, 6000], [9, 4000])],
  ])("doesn't remember %s", (_, overrides) => {
    expect(splitOf(overrides)).toBeUndefined();
  });
});

describe("matchingNames", () => {
  const names = usualNames(
    [
      past("Rewe"),
      past("Rewe"),
      past("dm"),
      past("dm"),
      past("Kino"),
      past("Strom", { amountInCents: 7400, ...percent([1, 6000], [2, 4000]) }),
    ],
    [1, 2],
    1,
  );
  const shown = (typed: string, amountInCents = 0, choseSplit = false) =>
    matchingNames(names, {
      typed,
      amountInCents,
      currency: "EUR",
      choseSplit,
    }).map((n) => n.name);

  it("shows three, and puts what cost exactly this amount first", () => {
    expect(shown("")).toEqual(["Rewe", "dm", "Kino"]);
    expect(shown("", 7400)).toEqual(["Strom", "Rewe", "dm"]);
  });

  it("narrows while typing, until there's nothing left to offer", () => {
    expect(shown("r")).toEqual(["Rewe", "Strom"]);
    expect(shown("re")).toEqual(["Rewe"]);
    expect(shown("rewe")).toEqual([]);
    expect(shown("strom ")).toEqual(["Strom"]);
    expect(shown("strom", 0, true)).toEqual([]);
    expect(shown("Strom Februar 2027")).toEqual(["Strom"]);
    expect(shown("Power strom")).toEqual([]);
    expect(shown("Stromkasten")).toEqual([]);
  });
});

it("a tapped name holds while more is typed behind it", () => {
  expect(startsWithName("Miete Januar", "Miete")).toBe(true);
  expect(startsWithName("miete", "Miete")).toBe(true);
  expect(startsWithName("Miete, Januar", "Miete")).toBe(true);
  expect(startsWithName("Mieterverein", "Miete")).toBe(false);
  expect(startsWithName("Miet", "Miete")).toBe(false);
  expect(startsWithName("Döner", "Miete")).toBe(false);
});
