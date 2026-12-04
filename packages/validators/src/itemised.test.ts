import { describe, expect, it } from "vitest";

import { translatorFor } from "@flatsby/i18n/translator";

import type { Itemised, ItemsYear } from "./itemised";
import {
  cardDots,
  guessLine,
  heatOf,
  itemisedPeriod,
  itemisedYearOn,
  placedGuesses,
  receiptLines,
  receiptText,
  slidesOf,
  wgTypeOf,
} from "./itemised";

const emptyHeat = () => Array.from({ length: 7 }, () => [0, 0, 0, 0, 0]);

const items = (overrides: Partial<ItemsYear> = {}): ItemsYear => ({
  total: 0,
  categories: [],
  top: [],
  heat: emptyHeat(),
  medianMinutes: null,
  longestOpen: null,
  fastest: null,
  first: null,
  latest: null,
  ...overrides,
});

const itemised = (overrides: Partial<Itemised> = {}): Itemised => ({
  year: 2026,
  from: "2026-01-01",
  to: "2026-12-03",
  currency: "EUR",
  items: items(),
  spending: {
    total: 0,
    count: 0,
    settlements: 0,
    categories: [],
    yourShare: 0,
  },
  chores: { total: 0, days: {}, titles: [] },
  guesses: [],
  ...overrides,
});

const busy = itemised({
  items: items({
    total: 1284,
    top: [{ name: "Hafermilch", total: 52 }],
    longestOpen: { name: "Backpapier", since: "2026-07-13" },
    fastest: { name: "Klopapier", added: "21:47", done: "21:58" },
    first: { name: "Sekt", at: "2026-01-01 00:14", done: true },
    latest: { name: "Sekt", at: "2026-11-28 19:02", done: false },
  }),
  spending: {
    total: 842_000,
    count: 140,
    settlements: 14,
    categories: [],
    yourShare: 210_500,
  },
  chores: { total: 247, days: {}, titles: [] },
});

describe("itemisedYearOn", () => {
  it("shows the year from December to the end of January", () => {
    expect(itemisedYearOn("2026-12-03")).toBe(2026);
    expect(itemisedYearOn("2027-01-31")).toBe(2026);
    expect(itemisedYearOn("2027-02-01")).toBeNull();
    expect(itemisedYearOn("2026-11-30")).toBeNull();
  });

  it("covers the year up to the day it was first opened", () => {
    expect(itemisedPeriod(2026, "2026-12-03")).toEqual({
      from: "2026-01-01",
      to: "2026-12-03",
    });
    expect(itemisedPeriod(2026, "2027-01-10").to).toBe("2026-12-31");
  });
});

describe("slidesOf", () => {
  it("plays every slide for a busy household", () => {
    expect(slidesOf(busy)).toEqual([
      "cover",
      "guessItems",
      "items",
      "anthem",
      "type",
      "wait",
      "guessSpent",
      "money",
      "guessChores",
      "chores",
      "bookends",
      "receipt",
    ]);
  });

  it("drops slides without enough behind them instead of showing zeros", () => {
    const slides = slidesOf(
      itemised({ ...busy, chores: { total: 3, days: {}, titles: [] } }),
    );
    expect(slides).not.toContain("chores");
    expect(slides).not.toContain("guessChores");
  });

  it("skips the whole year for a household with too little in it", () => {
    expect(slidesOf(itemised())).toBeNull();
    expect(
      slidesOf(itemised({ items: items({ total: 35, top: [] }) })),
    ).toBeNull();
  });
});

describe("wgTypeOf", () => {
  it("names the day most shopping happens on", () => {
    const heat = emptyHeat();
    heat[5] = [38, 10, 0, 0, 0];
    heat[1] = [0, 0, 10, 10, 0];
    expect(wgTypeOf(items({ total: 68, heat }))).toMatchObject({
      kind: "crew",
      weekday: "sa",
      slot: "0",
    });
  });

  it("calls a household night owls when a fifth of it happens at night", () => {
    const heat = emptyHeat();
    heat[2] = [0, 0, 30, 10, 12];
    expect(wgTypeOf(items({ total: 52, heat })).kind).toBe("nightOwls");
  });

  it("calls it little and often when no day stands out", () => {
    const heat = emptyHeat().map(() => [0, 5, 5, 0, 0]);
    expect(wgTypeOf(items({ total: 70, heat })).kind).toBe("littleAndOften");
  });
});

describe("heatOf", () => {
  it("puts late night after midnight into the night slot of that weekday", () => {
    const heat = heatOf([
      { weekday: 6, hour: 9, total: 3 },
      { weekday: 1, hour: 1, total: 2 },
    ]);
    expect(heat[5]?.[0]).toBe(3);
    expect(heat[0]?.[4]).toBe(2);
  });
});

describe("guesses", () => {
  it("names the guess nearest to the real number", () => {
    const line = guessLine(
      itemised({
        items: items({ total: 1284 }),
        guesses: [
          { question: "items", groupMemberId: 1, value: 600 },
          { question: "items", groupMemberId: 2, value: 1150 },
          { question: "items", groupMemberId: 3, value: 2000 },
        ],
      }),
      "items",
    );
    expect(line?.closest).toBe(2);
  });

  it("places nobody while a flatmate's value is still hidden", () => {
    expect(
      placedGuesses(
        itemised({
          guesses: [
            { question: "items", groupMemberId: 1, value: 900 },
            { question: "items", groupMemberId: 2, value: null },
          ],
        }),
        "items",
      ),
    ).toBeNull();
  });
});

describe("cardDots", () => {
  it("splits forty dots by each category's share of the year", () => {
    const dots = cardDots({
      total: 100,
      categories: [
        { category: "dairy", total: 50 },
        { category: "produce", total: 33 },
        { category: "household", total: 17 },
      ],
    });
    expect(dots).toHaveLength(40);
    expect(dots.filter((dot) => dot === "dairy")).toHaveLength(20);
    expect(dots.filter((dot) => dot === "produce")).toHaveLength(13);
    expect(dots.filter((dot) => dot === "household")).toHaveLength(7);
  });
});

describe("receipt", () => {
  it("prints what the story showed and nothing it dropped", () => {
    const slides = slidesOf(busy) ?? [];
    const labels = receiptLines(busy, slides, translatorFor("en"), "en").map(
      ({ label, value }) => `${label} ${value}`,
    );
    expect(labels).toContain("Things ticked off 1,284");
    expect(labels).toContain("Hafermilch 52×");
    expect(labels).toContain("Longest wait 143 d");
    expect(labels.at(-1)).toBe("Total 1 year");
  });

  it("reads in any font when shared as text", () => {
    const text = receiptText(
      "Sunset Villa",
      [
        { label: "Things ticked off", value: "609" },
        { label: "Hafermilch", value: "72×", indent: true },
        { label: "Backpapier", value: "", indent: true },
      ],
      "www.flatsby.com",
    );
    expect(text.split("\n")).toEqual([
      "Sunset Villa",
      "",
      "Things ticked off: 609",
      "· Hafermilch 72×",
      "· Backpapier",
      "",
      "www.flatsby.com",
    ]);
  });
});
