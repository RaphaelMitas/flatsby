import { beforeEach, describe, expect, it, vi } from "vitest";

import { itemisedRouter } from "./itemisedRouter";
import { testContext, testUser } from "./testContext";

const { fakeDb, touchYear } = vi.hoisted(() => {
  const touchYear = vi.fn(() => {
    throw new Error("the year was read or written");
  });
  return {
    touchYear,
    fakeDb: {
      query: {
        groups: { findFirst: vi.fn() },
        groupMembers: { findFirst: vi.fn() },
      },
      select: touchYear,
      insert: touchYear,
    },
  };
});

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));

const caller = itemisedRouter.createCaller(testContext(testUser));

beforeEach(() => {
  vi.clearAllMocks();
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
    expect(touchYear).not.toHaveBeenCalled();
  });
});
