import { beforeEach, describe, expect, it, vi } from "vitest";

import { classify } from "../utils/classify";
import { shoppingList } from "./shoppingListRouter";
import { testContext, testUser } from "./testContext";

const { fakeDb, set, activeMembers, captureUserEvent } = vi.hoisted(() => {
  const activeMembers = vi.fn(async () => [{ id: 1, isActive: true }]);
  const set = vi.fn((_values: Record<string, unknown>) => ({
    where: () =>
      Object.assign(Promise.resolve([]), {
        returning: () => Promise.resolve([{ id: 4 }]),
      }),
  }));
  return {
    set,
    activeMembers,
    captureUserEvent: vi.fn(),
    fakeDb: {
      select: () => ({ from: () => ({ where: activeMembers }) }),
      query: {
        shoppingListItems: { findFirst: vi.fn() },
        shoppingLists: { findFirst: vi.fn() },
        groupMembers: { findFirst: vi.fn() },
      },
      update: () => ({ set }),
    },
  };
});

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));
vi.mock("../utils/classify", () => ({ classify: vi.fn(async () => "other") }));
vi.mock("../lib/posthog", () => ({ captureUserEvent }));

const claim = (groupMemberId: number | null) =>
  shoppingList
    .createCaller(testContext(testUser))
    .claimShoppingListItem({ id: 4, groupMemberId });

const update = (input: { categoryId: "ai-auto-select"; completed: boolean }) =>
  shoppingList
    .createCaller(testContext(testUser))
    .updateShoppingListItem({ id: 4, name: "Milk", ...input });

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.query.shoppingListItems.findFirst.mockResolvedValue({
    id: 4,
    name: "Milk",
    categoryId: "dairy",
    completed: false,
    claimedByGroupMemberId: 2,
    shoppingList: {
      group: {
        id: 3,
        groupMembers: [{ id: 1, userId: testUser.id, isActive: true }],
      },
    },
  });
});

describe("shoppingList.updateShoppingListItem", () => {
  it("keeps the category on a tick sent before the add's auto-select came back", async () => {
    await expect(
      update({ categoryId: "ai-auto-select", completed: true }),
    ).resolves.toMatchObject({ success: true });

    expect(classify).not.toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "dairy", completed: true }),
    );
  });

  it("classifies again when auto-select is picked in the edit form", async () => {
    await update({ categoryId: "ai-auto-select", completed: false });

    expect(classify).toHaveBeenCalledTimes(1);
  });
});

describe("shoppingList item claims", () => {
  it("assigns any active member of the item's group, and releases", async () => {
    activeMembers.mockResolvedValueOnce([{ id: 5, isActive: true }]);
    await expect(claim(5)).resolves.toMatchObject({ success: true });
    expect(set).toHaveBeenLastCalledWith({ claimedByGroupMemberId: 5 });

    await expect(claim(null)).resolves.toMatchObject({ success: true });
    expect(set).toHaveBeenLastCalledWith({ claimedByGroupMemberId: null });
  });

  it("reports whether a claim was yours, someone else's, or a release", async () => {
    const claimActions = () =>
      captureUserEvent.mock.calls
        .map(([event]) => event)
        .filter((event) => event.event === "shopping_item_claim_changed")
        .map((event) => [
          event.additionalProperties.action,
          event.additionalProperties.groupId,
        ]);
    await claim(1);
    activeMembers.mockResolvedValueOnce([{ id: 5, isActive: true }]);
    await claim(5);
    await claim(null);

    expect(claimActions()).toEqual([
      ["claim", 3],
      ["assign", 3],
      ["release", 3],
    ]);
  });

  it("refuses to assign someone who is not an active member of the item's group", async () => {
    activeMembers.mockResolvedValueOnce([]);

    await expect(claim(8)).resolves.toMatchObject({ success: false });
    expect(set).not.toHaveBeenCalled();
  });

  it("refuses a claim on an item in a group the caller is not in", async () => {
    fakeDb.query.shoppingListItems.findFirst.mockResolvedValue({
      id: 4,
      completed: false,
      claimedByGroupMemberId: null,
      shoppingList: { group: { id: 9, groupMembers: [] } },
    });

    await expect(claim(1)).resolves.toMatchObject({ success: false });
    expect(set).not.toHaveBeenCalled();
  });

  it("clears the claim when the item is ticked, and keeps it on untick", async () => {
    await update({ categoryId: "ai-auto-select", completed: true });
    expect(set).toHaveBeenLastCalledWith(
      expect.objectContaining({ claimedByGroupMemberId: null }),
    );

    await update({ categoryId: "ai-auto-select", completed: false });
    expect(set.mock.lastCall?.[0]).not.toHaveProperty("claimedByGroupMemberId");
  });
});

describe("shoppingList.getShoppingList", () => {
  it("loads a list in a group with a placeholder member", async () => {
    const joinedOn = new Date();
    fakeDb.query.groupMembers.findFirst.mockResolvedValue({
      id: 1,
      groupId: 3,
      userId: testUser.id,
      placeholderName: null,
      role: "admin",
      joinedOn,
      isActive: true,
    });
    fakeDb.query.shoppingLists.findFirst.mockResolvedValue({
      id: 5,
      groupId: 3,
      name: "Rewe",
      icon: null,
      description: null,
      createdAt: joinedOn,
      group: {
        id: 3,
        groupMembers: [
          {
            id: 1,
            placeholderName: null,
            user: { email: testUser.email, name: testUser.name, image: null },
          },
          { id: 2, placeholderName: "Anna", user: null },
        ],
      },
    });

    await expect(
      shoppingList
        .createCaller(testContext(testUser))
        .getShoppingList({ groupId: 3, shoppingListId: 5 }),
    ).resolves.toMatchObject({
      success: true,
      data: {
        shoppingList: {
          group: {
            groupMembers: [
              { id: 1 },
              { id: 2, user: { name: "Anna", email: null, image: null } },
            ],
          },
        },
      },
    });
  });
});
