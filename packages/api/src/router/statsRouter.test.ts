import { beforeEach, describe, expect, it, vi } from "vitest";

import { localDateIn } from "@flatsby/validators/calendar";

import { queryChain } from "./queryChain";
import { statsRouter } from "./statsRouter";
import {
  capableExpoHeaders,
  legacyExpoHeaders,
  testContext,
  testUser,
} from "./testContext";

const { fakeDb } = vi.hoisted(() => ({
  fakeDb: {
    query: {
      groups: { findFirst: vi.fn() },
      expenses: { findMany: vi.fn() },
    },
    select: vi.fn(),
    selectDistinctOn: vi.fn(),
  },
}));

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));

const custom = "custom-3f9a1c2e";
const rowless = "custom-0000beef";
const timeZone = "Europe/Berlin";

const statistics = (
  headers: Headers,
  keys: { shopping: string[]; expense: string[] },
) => {
  const day = localDateIn(timeZone);
  const keyRows = (kind: string, values: string[]) =>
    queryChain(values.map((key) => ({ kind, key, parent: null })));
  if (headers.has("x-flatsby-capabilities")) {
    fakeDb.select.mockReturnValueOnce(keyRows("shopping", keys.shopping));
  }
  fakeDb.select.mockReturnValueOnce(keyRows("expense", keys.expense));
  fakeDb.select
    .mockReturnValueOnce(
      queryChain([
        { day, subcategory: custom, household: 500, share: 250 },
        { day, subcategory: rowless, household: 300, share: 100 },
        { day, subcategory: "gas", household: 200, share: 50 },
      ]),
    )
    .mockReturnValueOnce(
      queryChain([
        { day, category: custom, total: 1 },
        { day, category: rowless, total: 2 },
        { day, category: "dairy", total: 4 },
      ]),
    )
    .mockReturnValueOnce(queryChain([{ items: 7, medianDays: null }]))
    .mockReturnValueOnce(queryChain([]));
  return statsRouter
    .createCaller(testContext(testUser, headers))
    .getStatistics({ groupId: 3, range: "thisYear", timeZone });
};

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.select.mockReset();
  fakeDb.query.groups.findFirst.mockResolvedValue({
    id: 3,
    currency: "EUR",
    groupMembers: [
      {
        id: 1,
        userId: testUser.id,
        placeholderName: null,
        role: "admin",
        joinedOn: new Date("2026-01-01"),
        isActive: true,
        user: { name: testUser.name, email: testUser.email, image: null },
      },
    ],
  });
  fakeDb.query.expenses.findMany.mockResolvedValue([]);
  fakeDb.selectDistinctOn.mockReturnValue(queryChain([]));
});

describe("stats.getStatistics", () => {
  it("sums every custom key into other for an old app", async () => {
    const result = await statistics(legacyExpoHeaders(), {
      shopping: [],
      expense: [],
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        spending: {
          categories: [
            { category: "other", share: 350, household: 800 },
            { category: "transport", share: 50, household: 200 },
          ],
        },
        shopping: {
          categories: [
            { category: "dairy", total: 4 },
            { category: "other", total: 3 },
          ],
        },
      },
    });
  });

  it("keeps the keys with a row apart for a capable client", async () => {
    const result = await statistics(capableExpoHeaders(), {
      shopping: [custom],
      expense: [custom],
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        spending: {
          categories: [
            { category: custom, share: 250 },
            { category: "other", share: 100 },
            { category: "transport", share: 50 },
          ],
        },
        shopping: {
          categories: [
            { category: "dairy", total: 4 },
            { category: "other", total: 2 },
            { category: custom, total: 1 },
          ],
        },
      },
    });
  });
});
