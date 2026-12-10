import { beforeEach, describe, expect, it, vi } from "vitest";

import { itemisedRouter } from "./itemisedRouter";
import { queryChain } from "./queryChain";
import { testContext, testUser } from "./testContext";

const { fakeDb } = vi.hoisted(() => {
  const touchYear = (): unknown => {
    throw new Error("the year was read or written");
  };
  return {
    fakeDb: {
      query: {
        groups: { findFirst: vi.fn() },
        groupMembers: { findFirst: vi.fn() },
        expenses: { findMany: vi.fn() },
      },
      select: vi.fn(touchYear),
      insert: vi.fn(touchYear),
    },
  };
});

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));

const caller = itemisedRouter.createCaller(testContext(testUser));

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.select.mockReset();
  fakeDb.insert.mockReset();
  fakeDb.query.groups.findFirst.mockResolvedValue({
    id: 3,
    currency: "EUR",
    groupMembers: [
      {
        id: 7,
        userId: "someone-else",
        placeholderName: null,
        role: "admin",
        joinedOn: new Date(),
        isActive: true,
        user: { name: "Mia", email: null, image: null },
      },
    ],
  });
  fakeDb.query.groupMembers.findFirst.mockResolvedValue(undefined);
});

describe("itemised", () => {
  it.each([
    ["get", () => caller.get({ groupId: 3, timeZone: "Europe/Berlin" })],
    [
      "guess",
      () =>
        caller.guess({ groupId: 3, year: 2026, question: "items", value: 900 }),
    ],
  ])("%s refuses someone who is not in the group", async (_name, call) => {
    await expect(call()).resolves.toMatchObject({ success: false });
    expect(fakeDb.select).not.toHaveBeenCalled();
    expect(fakeDb.insert).not.toHaveBeenCalled();
  });
});

describe("itemised.get", () => {
  const custom = "custom-3f9a1c2e";

  it("folds custom categories into other so the snapshot keeps its built-in shape", async () => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-10T12:00:00Z"),
    });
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
    const results = [
      [],
      [
        { category: custom, total: 2 },
        { category: "dairy", total: 3 },
        { category: "other", total: 1 },
      ],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [
        { subcategory: custom, total: 500, count: 1 },
        { subcategory: "gas", total: 200, count: 1 },
        { subcategory: "other", total: 100, count: 1 },
      ],
      [],
      [],
      [],
    ];
    fakeDb.select.mockImplementation(() => queryChain(results.shift() ?? []));
    fakeDb.insert.mockImplementation(() => queryChain([]));

    const result = await caller.get({ groupId: 3, timeZone: "Europe/Berlin" });
    vi.useRealTimers();

    expect(result).toMatchObject({
      success: true,
      data: {
        items: {
          categories: [
            { category: "dairy", total: 3 },
            { category: "other", total: 3 },
          ],
        },
        spending: {
          categories: [
            { category: "other", total: 600 },
            { category: "transport", total: 200 },
          ],
        },
      },
    });
  });
});
