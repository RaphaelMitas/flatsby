import { describe, expect, it } from "vitest";

import type { Statistics } from "./statistics";
import { paceAt, paceSummary } from "./home";
import {
  barHeights,
  categoryTotals,
  convertedShares,
  daysOnList,
  isStatisticsEmpty,
  scrubbedShare,
  shoppingStatistics,
  spendingStatistics,
  statisticsPeriod,
  statisticsWindow,
  swapShareAndHousehold,
} from "./statistics";

const noParents = new Map<string, string>();

const spendingOf = (
  days: Parameters<typeof spendingStatistics>[0],
  period: Parameters<typeof spendingStatistics>[1],
) => spendingStatistics(days, period, noParents);

const month = (range: string, today: string) => {
  const period = statisticsPeriod(range, today, "2020-01-01");
  if (!period) throw new Error(`${range} is not shown on ${today}`);
  return period;
};

describe("statisticsPeriod", () => {
  it("takes last month and the last three months across the new year", () => {
    expect(statisticsPeriod("2026-12", "2027-01-15", "2020-01-01")).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      today: "2027-01-15",
      pace: "wholeMonth",
    });
    expect(
      statisticsPeriod("last3Months", "2027-01-15", "2020-01-01"),
    ).toMatchObject({ from: "2026-11-01", to: "2027-01-15", pace: null });
  });

  it("takes only the six months shown", () => {
    expect(
      statisticsPeriod("2026-08", "2027-01-15", "2020-01-01"),
    ).toMatchObject({ from: "2026-08-01", to: "2026-08-31" });
    expect(statisticsPeriod("2026-07", "2027-01-15", "2020-01-01")).toBeNull();
    expect(statisticsPeriod("2027-02", "2027-01-15", "2020-01-01")).toBeNull();
  });

  it("ignores a recent join date except for since joined", () => {
    expect(
      statisticsPeriod("thisYear", "2026-11-19", "2026-11-10"),
    ).toMatchObject({ from: "2026-01-01", to: "2026-11-19", pace: null });
    expect(statisticsPeriod("2026-11", "2026-11-19", "2026-11-10")?.from).toBe(
      "2026-11-01",
    );
    expect(
      statisticsPeriod("sinceJoined", "2026-11-19", "2026-11-10")?.from,
    ).toBe("2026-11-10");
  });

  it("covers six months in the window even for a short range", () => {
    expect(statisticsWindow(month("2027-02", "2027-02-10"))).toEqual({
      from: "2026-09-01",
      to: "2027-02-10",
    });
  });

  it("reaches one month further back to compare the oldest month shown", () => {
    expect(statisticsWindow(month("2026-09", "2027-02-10"))).toEqual({
      from: "2026-08-01",
      to: "2027-02-10",
    });
  });
});

describe("convertedShares", () => {
  const expense = {
    day: "2026-11-03",
    subcategory: "groceries",
    amountInCents: 1000,
    currency: "USD",
    convertedAmountInCents: 920,
    convertedCurrency: "EUR",
    expenseSplits: [
      { groupMemberId: 1, amountInCents: 333 },
      { groupMemberId: 2, amountInCents: 333 },
      { groupMemberId: 3, amountInCents: 334 },
    ],
  };

  it("gives the leftover cent to the largest remainder", () => {
    const shareOf = (groupMemberId: number) =>
      convertedShares([expense], groupMemberId)[0]?.share;

    expect([shareOf(1), shareOf(2), shareOf(3)]).toEqual([307, 306, 307]);
  });

  it("gives a member outside the split nothing", () => {
    expect(convertedShares([expense], 4)[0]?.share).toBe(0);
  });
});

describe("spendingStatistics", () => {
  const period = month("2026-11", "2026-11-19");

  it("counts a household's own subcategory under the group it was added to", () => {
    const { categories } = spendingStatistics(
      [
        { day: "2026-11-04", subcategory: "coffee", household: 9, share: 3 },
        {
          day: "2026-11-05",
          subcategory: "custom-0000cafe",
          household: 6,
          share: 2,
        },
        {
          day: "2026-11-06",
          subcategory: "custom-0000beef",
          household: 30,
          share: 10,
        },
      ],
      period,
      new Map([["custom-0000cafe", "food-drinks"]]),
    );

    expect(categories).toEqual([
      { category: "custom-0000beef", household: 30, share: 10 },
      { category: "food-drinks", household: 15, share: 5 },
    ]);
  });

  it("counts a category the member has no share in for the household only", () => {
    const spending = spendingOf(
      [{ day: "2026-11-04", subcategory: "rent", household: 800, share: 0 }],
      period,
    );
    expect(spending.household).toBe(800);
    expect(spending.categories).toEqual([]);
  });

  it("compares a whole month with the whole longer month before", () => {
    const { pace } = spendingOf(
      [
        { day: "2027-01-31", subcategory: "rent", household: 6, share: 6 },
        { day: "2027-02-10", subcategory: "rent", household: 4, share: 4 },
      ],
      month("2027-02", "2027-03-05"),
    );

    expect(pace?.previous).toHaveLength(28);
    expect(pace && paceSummary(pace)).toEqual({
      total: 4,
      difference: -2,
      direction: "less",
    });
  });

  it("leads with the household when asked to, with its own month before", () => {
    const { share, household, pace } = swapShareAndHousehold(
      spendingOf(
        [
          { day: "2026-10-03", subcategory: "rent", household: 50, share: 20 },
          { day: "2026-11-04", subcategory: "rent", household: 90, share: 30 },
        ],
        month("2026-11", "2026-11-19"),
      ),
    );

    expect({ share, household }).toEqual({ share: 90, household: 30 });
    expect(pace && paceSummary(pace)).toMatchObject({
      total: 90,
      difference: 40,
    });
  });

  it("keeps the same six months when an older month is picked", () => {
    const spending = spendingOf(
      [
        { day: "2026-08-02", subcategory: "rent", household: 300, share: 100 },
        { day: "2026-11-04", subcategory: "rent", household: 90, share: 30 },
      ],
      month("2026-08", "2026-11-19"),
    );

    expect(spending.share).toBe(100);
    expect(spending.months.map(({ household }) => household)).toEqual([
      0, 0, 300, 0, 0, 90,
    ]);
  });

  it("zero-fills six months ending today and leaves out later days", () => {
    const spending = spendingOf(
      [
        { day: "2026-05-31", subcategory: "rent", household: 99, share: 99 },
        { day: "2026-08-02", subcategory: "rent", household: 300, share: 100 },
        { day: "2026-11-20", subcategory: "rent", household: 99, share: 99 },
      ],
      period,
    );

    expect(spending.months).toEqual([
      { month: "2026-06", share: 0, household: 0 },
      { month: "2026-07", share: 0, household: 0 },
      { month: "2026-08", share: 100, household: 300 },
      { month: "2026-09", share: 0, household: 0 },
      { month: "2026-10", share: 0, household: 0 },
      { month: "2026-11", share: 0, household: 0 },
    ]);
    expect(spending.household).toBe(0);
  });
});

describe("statistics with a custom category", () => {
  const period = month("2026-11", "2026-11-19");
  const custom = "custom-3f9a1c2e";

  it("gives a custom expense category its own slice next to the built-in groups", () => {
    const spending = spendingOf(
      [
        { day: "2026-11-02", subcategory: custom, household: 300, share: 150 },
        {
          day: "2026-11-03",
          subcategory: "groceries",
          household: 90,
          share: 45,
        },
        { day: "2026-11-04", subcategory: "coffee", household: 20, share: 10 },
        { day: "2026-11-05", subcategory: "junk", household: 8, share: 4 },
      ],
      period,
    );

    expect(spending.categories).toEqual([
      { category: custom, share: 150, household: 300 },
      { category: "food-drinks", share: 55, household: 110 },
      { category: "other", share: 4, household: 8 },
    ]);
  });

  it("counts shopping items by the keys in the data", () => {
    const days = [
      { day: "2026-11-02", category: custom, total: 2 },
      { day: "2026-11-03", category: "dairy", total: 2 },
      { day: "2026-11-04", category: "produce", total: 5 },
      { day: "2026-11-05", category: custom, total: 1 },
    ];

    expect(categoryTotals(days)).toEqual([
      { category: "produce", total: 5 },
      { category: custom, total: 3 },
      { category: "dairy", total: 2 },
    ]);
    expect(
      shoppingStatistics(days, period, {
        items: 0,
        medianDays: null,
      }).months.at(-1)?.categories,
    ).toEqual({ [custom]: 3, dairy: 2, produce: 5 });
  });

  it("puts a custom category after the built-ins on a tie", () => {
    expect(
      categoryTotals([
        { category: custom, total: 2 },
        { category: "other", total: 1 },
        { category: null, total: 1 },
        { category: "dairy", total: 2 },
      ]),
    ).toEqual([
      { category: "dairy", total: 2 },
      { category: "other", total: 2 },
      { category: custom, total: 2 },
    ]);
  });
});

describe("scrubbing a picked month", () => {
  const size = { width: 270, height: 100 };
  const { pace } = spendingOf(
    [
      { day: "2026-01-30", subcategory: "rent", household: 9000, share: 5000 },
      { day: "2026-02-10", subcategory: "rent", household: 300, share: 100 },
    ],
    month("2026-02", "2026-03-10"),
  );
  if (!pace) throw new Error("a month has a pace");
  const at = (day: number) =>
    scrubbedShare(pace, paceAt(pace, "2026-02-28", size, (day - 1) * 10));

  it("compares a day with the same day of the month before", () => {
    expect(at(27)).toMatchObject({
      by: "2026-02-27",
      share: 100,
      household: 300,
      comparison: "more",
      amount: 100,
      before: "2026-01-27",
    });
  });

  it("names the end of the longer month before on the last day", () => {
    expect(at(28)).toMatchObject({
      comparison: "less",
      amount: 4900,
      before: "2026-01-31",
    });
  });
});

describe("isStatisticsEmpty", () => {
  const statistics = (household: number, lastMonth: number): Statistics => ({
    wholeMonth: false,
    from: "2026-01-01",
    to: "2026-11-19",
    spending: {
      share: 0,
      household,
      pace: null,
      categories: [],
      months: [{ month: "2026-11", share: 0, household: 0 }],
    },
    shopping: {
      total: 0,
      pace: null,
      months: [{ month: "2026-11", total: lastMonth, categories: {} }],
      categories: [],
      daysOnList: null,
    },
    chores: {
      total: 0,
      pace: null,
      months: [{ month: "2026-11", total: 0 }],
      titles: [],
    },
  });

  it("keeps a range total that lies before the months shown", () => {
    expect(isStatisticsEmpty(statistics(1200, 0))).toBe(false);
  });

  it("keeps month bars when the range itself is empty", () => {
    expect(isStatisticsEmpty(statistics(0, 3))).toBe(false);
  });

  it("is empty when there is nothing at all", () => {
    expect(isStatisticsEmpty(statistics(0, 0))).toBe(true);
  });
});

describe("daysOnList", () => {
  it("needs five items and rounds up to at least a day", () => {
    expect(daysOnList({ items: 4, medianDays: 3 })).toBeNull();
    expect(daysOnList({ items: 5, medianDays: 0.01 })).toBe(1);
    expect(daysOnList({ items: 5, medianDays: 2.2 })).toBe(3);
  });
});

describe("barHeights", () => {
  it("draws nothing when every value is zero", () => {
    expect(barHeights([0, 0, 0], 80)).toEqual([0, 0, 0]);
  });
});
