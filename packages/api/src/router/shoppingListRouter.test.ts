import type { CategoryRow } from "@flatsby/validators/group-categories";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { categoryIds } from "@flatsby/validators/categories";

import { classify } from "../utils/classify";
import { queryChain, sqlParams } from "./queryChain";
import { shoppingList } from "./shoppingListRouter";
import {
  capableExpoHeaders,
  legacyExpoHeaders,
  testContext,
  testUser,
} from "./testContext";

const { fakeDb, set } = vi.hoisted(() => {
  const set = vi.fn((_values: Record<string, unknown>) => ({
    where: () => ({ returning: () => Promise.resolve([{ id: 4 }]) }),
  }));
  return {
    set,
    fakeDb: {
      query: {
        shoppingListItems: { findFirst: vi.fn(), findMany: vi.fn() },
        shoppingLists: { findFirst: vi.fn() },
        groupMembers: { findFirst: vi.fn() },
      },
      select: vi.fn(),
      update: () => ({ set }),
    },
  };
});

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));
vi.mock("../utils/classify", () => ({ classify: vi.fn(async () => "other") }));

const custom = "custom-3f9a1c2e";
const rowless = "custom-0000beef";

const callerWith = (headers?: Headers) =>
  shoppingList.createCaller(testContext(testUser, headers));

const groupHasRows = (...keys: string[]) =>
  fakeDb.select.mockReturnValueOnce(
    queryChain(keys.map((key) => row({ key }))),
  );

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  kind: "shopping",
  key: custom,
  parent: null,
  name: null,
  description: null,
  icon: null,
  color: null,
  hidden: false,
  ...overrides,
});

const update = (
  input: { categoryId: string; completed: boolean; name?: string },
  headers?: Headers,
) =>
  callerWith(headers).updateShoppingListItem({ id: 4, name: "Milk", ...input });

const storedItem = (categoryId: string) =>
  fakeDb.query.shoppingListItems.findFirst.mockResolvedValue({
    id: 4,
    name: "Milk",
    categoryId,
    completed: false,
    shoppingList: {
      group: {
        id: 3,
        groupMembers: [{ id: 1, userId: testUser.id, isActive: true }],
      },
    },
  });

const item = (id: number, categoryId: string) => ({
  id,
  name: `Item ${id}`,
  completed: false,
  createdAt: new Date(),
  categoryId,
  completedAt: null,
  completedByGroupMemberId: null,
  createdByGroupMemberId: 1,
});

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.select.mockReset();
  storedItem("dairy");
  fakeDb.query.groupMembers.findFirst.mockResolvedValue({
    id: 1,
    groupId: 3,
    userId: testUser.id,
    isActive: true,
  });
  fakeDb.query.shoppingLists.findFirst.mockResolvedValue({
    id: 5,
    name: "Rewe",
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
    fakeDb.select.mockReturnValueOnce(queryChain([]));

    await update({ categoryId: "ai-auto-select", completed: false });

    expect(classify).toHaveBeenCalledTimes(1);
  });

  it("offers the model the group's visible categories under their names", async () => {
    fakeDb.select.mockReturnValueOnce(
      queryChain([
        row({ key: "produce", name: "Obst" }),
        row({ key: "dairy", hidden: true }),
        row({ key: custom, name: "Drogerie", icon: "spray-can" }),
      ]),
    );

    await update({ categoryId: "ai-auto-select", completed: false });

    const options = vi.mocked(classify).mock.calls[0]?.[0].options ?? [];
    expect(options.map(({ id }) => id)).toEqual([
      ...categoryIds.filter((id) => id !== "dairy" && id !== "other"),
      custom,
      "other",
    ]);
    expect(options).toContainEqual({
      id: "produce",
      description: "Obst: Fruits, vegetables, fresh herbs",
    });
    expect(options).toContainEqual({ id: custom, description: "Drogerie" });
  });

  it("files under other without asking the model when only other is visible", async () => {
    fakeDb.select.mockReturnValueOnce(
      queryChain(
        categoryIds
          .filter((id) => id !== "other")
          .map((key) => row({ key, hidden: true })),
      ),
    );

    await update({ categoryId: "ai-auto-select", completed: false });

    expect(classify).not.toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "other" }),
    );
  });

  it("stores a value that is neither built-in nor custom as other", async () => {
    await update({ categoryId: "ai-auto-select-v2", completed: false });

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "other" }),
    );
  });

  it("keeps a custom key when an old app sends back the other it was shown", async () => {
    storedItem(custom);

    await update(
      { categoryId: "other", completed: false, name: "Shampoo" },
      legacyExpoHeaders(),
    );

    expect(fakeDb.select).not.toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: custom, name: "Shampoo" }),
    );
  });

  it("moves an item to other when a capable client picks it on a key with a row", async () => {
    storedItem(custom);
    groupHasRows(custom);

    await update(
      { categoryId: "other", completed: false, name: "Shampoo" },
      capableExpoHeaders(),
    );

    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "other" }),
    );
  });
});

describe("shoppingList.getShoppingListItems", () => {
  const items = (headers: Headers | undefined, categoryId?: string) =>
    callerWith(headers).getShoppingListItems({
      groupId: 3,
      shoppingListId: 5,
      categoryId,
    });

  const where = () =>
    sqlParams(
      fakeDb.query.shoppingListItems.findMany.mock.calls[0]?.[0]?.where,
    );

  beforeEach(() => {
    fakeDb.query.shoppingListItems.findMany.mockResolvedValue([
      item(1, custom),
      item(2, rowless),
      item(3, "dairy"),
    ]);
  });

  it("shows an old app only built-in categories, without loading the rows", async () => {
    const result = await items(legacyExpoHeaders());

    expect(fakeDb.select).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: true,
      data: {
        items: [
          { categoryId: "other" },
          { categoryId: "other" },
          { categoryId: "dairy" },
        ],
      },
    });
  });

  it("shows a capable client its custom key, and other for a key without a row", async () => {
    groupHasRows(custom);

    await expect(items(capableExpoHeaders())).resolves.toMatchObject({
      data: {
        items: [
          { categoryId: custom },
          { categoryId: "other" },
          { categoryId: "dairy" },
        ],
      },
    });
  });

  it("filters other for an old app as everything that is not built-in", async () => {
    await items(legacyExpoHeaders(), "other");

    expect(where()).not.toContain(custom);
    expect(where()).toContain("dairy");
    expect(where()).not.toContain("other");
  });

  it("filters other for a capable client without the keys that have a row", async () => {
    groupHasRows(custom);

    await items(undefined, "other");

    expect(where()).toContain(custom);
    expect(where()).not.toContain(rowless);
  });

  it("keeps other itself in the other filter once the group renamed it", async () => {
    groupHasRows("other", custom);

    await items(undefined, "other");

    expect(where()).toContain(custom);
    expect(where()).not.toContain("other");
  });

  it("filters by a custom key", async () => {
    groupHasRows(custom);

    await items(undefined, custom);

    expect(where()).toEqual([5, custom]);
  });
});

describe("shoppingList.getCategoryCounts", () => {
  const counts = (headers?: Headers) =>
    callerWith(headers).getCategoryCounts({ groupId: 3, shoppingListId: 5 });

  const countRows = queryChain([
    { categoryId: "dairy", count: 2 },
    { categoryId: custom, count: 1 },
    { categoryId: rowless, count: 3 },
    { categoryId: "other", count: 4 },
  ]);

  it("sums what an old app sees as other", async () => {
    fakeDb.select.mockReturnValueOnce(countRows);

    await expect(counts(legacyExpoHeaders())).resolves.toEqual({
      success: true,
      data: { counts: { dairy: 2, other: 8 }, total: 10 },
    });
  });

  it("keeps a key with a row for a capable client and sums the rest into other", async () => {
    groupHasRows(custom);
    fakeDb.select.mockReturnValueOnce(countRows);

    await expect(counts()).resolves.toEqual({
      success: true,
      data: { counts: { dairy: 2, [custom]: 1, other: 7 }, total: 10 },
    });
  });
});

describe("shoppingList.suggestItems", () => {
  const suggest = (headers?: Headers) =>
    callerWith(headers).suggestItems({ groupId: 3, query: "sha" });

  const suggestions = () =>
    queryChain([
      { name: "Shampoo", frequency: 3, categoryId: custom },
      { name: "Shallots", frequency: 1, categoryId: rowless },
    ]);

  it("suggests other to an old app", async () => {
    fakeDb.select.mockReturnValueOnce(suggestions());

    await expect(suggest(legacyExpoHeaders())).resolves.toMatchObject({
      data: [{ categoryId: "other" }, { categoryId: "other" }],
    });
  });

  it("suggests a key with a row to a capable client", async () => {
    groupHasRows(custom);
    fakeDb.select.mockReturnValueOnce(suggestions());

    await expect(suggest(capableExpoHeaders())).resolves.toMatchObject({
      data: [{ categoryId: custom }, { categoryId: "other" }],
    });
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
