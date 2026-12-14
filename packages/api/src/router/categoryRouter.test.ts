import type { SaveCategoryInput } from "@flatsby/validators/group-categories";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { groupCategories } from "@flatsby/db/schema";

import { categoryRouter } from "./categoryRouter";
import { queryChain } from "./queryChain";
import { testContext, testUser } from "./testContext";

const { fakeDb } = vi.hoisted(() => ({
  fakeDb: {
    query: { groupMembers: { findFirst: vi.fn() } },
    select: vi.fn(),
    insert: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));

const caller = categoryRouter.createCaller(testContext(testUser));
const custom = "custom-3f9a1c2e";

const drogerie = {
  groupId: 3,
  kind: "shopping",
  key: custom,
  name: "Drogerie",
  icon: "spray-can",
  color: "teal",
  hidden: false,
} satisfies SaveCategoryInput;

const { groupId: _groupId, ...look } = drogerie;
const savedRow = { ...look, parent: null, description: null };

interface StoredRow {
  kind: string;
  key: string;
  parent: string | null;
  hidden: boolean;
}

const customRows = (
  rows: number,
  visible: number,
  { kind, parent }: Pick<StoredRow, "kind" | "parent"> = {
    kind: "shopping",
    parent: null,
  },
): StoredRow[] =>
  Array.from({ length: rows }, (_, index) => ({
    kind,
    key: `custom-${index.toString(16).padStart(8, "0")}`,
    parent,
    hidden: index >= visible,
  }));

const groupHolds = (rows: StoredRow[]) =>
  fakeDb.select
    .mockReturnValueOnce(queryChain([{ id: 3 }]))
    .mockReturnValueOnce(queryChain(rows));

const otherCustomRows = (rows: number, visible: number) =>
  groupHolds(customRows(rows, visible));

const upsert = () => fakeDb.insert.mock.results.at(-1)?.value.args;

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.select.mockReset();
  fakeDb.insert.mockReset();
  fakeDb.transaction.mockReset();
  fakeDb.query.groupMembers.findFirst.mockResolvedValue({
    id: 1,
    groupId: 3,
    userId: testUser.id,
    isActive: true,
  });
});

const asMember = () => {
  fakeDb.transaction.mockImplementation((run) => run(fakeDb));
  fakeDb.insert.mockImplementation(() => queryChain([savedRow]));
};

describe("category", () => {
  it.each([
    ["list", () => caller.list({ groupId: 4 })],
    ["save", () => caller.save({ ...drogerie, groupId: 4 })],
  ])("%s refuses someone who is not in the group", async (_name, call) => {
    fakeDb.query.groupMembers.findFirst.mockResolvedValue(undefined);

    await expect(call()).resolves.toMatchObject({ success: false });
    expect(fakeDb.select).not.toHaveBeenCalled();
    expect(fakeDb.transaction).not.toHaveBeenCalled();
  });

  it("lists the group's rows", async () => {
    fakeDb.select.mockReturnValueOnce(queryChain([savedRow]));

    await expect(caller.list({ groupId: 3 })).resolves.toEqual({
      success: true,
      data: [savedRow],
    });
  });

  it.each<[string, Partial<SaveCategoryInput>]>([
    ["a key that is neither built-in nor custom", { key: "custom-xyz" }],
    ["a built-in of the other kind", { key: "dairy", kind: "expense" }],
    ["a custom category without a name", { name: null }],
    [
      "a save that changes nothing",
      { name: undefined, icon: undefined, color: undefined, hidden: undefined },
    ],
    [
      "an icon on a built-in expense group",
      {
        kind: "expense",
        key: "transport",
        name: null,
        color: null,
      },
    ],
    [
      "hiding other",
      { key: "other", name: null, icon: null, color: null, hidden: true },
    ],
  ])("rejects %s", async (_name, change) => {
    await expect(caller.save({ ...drogerie, ...change })).rejects.toThrow();
    expect(fakeDb.transaction).not.toHaveBeenCalled();
  });

  it("creates a custom category under the cap and retries it idempotently", async () => {
    asMember();
    otherCustomRows(29, 29);
    otherCustomRows(29, 29);

    await expect(caller.save(drogerie)).resolves.toEqual({
      success: true,
      data: savedRow,
    });
    await expect(caller.save(drogerie)).resolves.toMatchObject({
      success: true,
    });

    expect(upsert()?.onConflictDoUpdate?.[0]).toEqual({
      target: [
        groupCategories.groupId,
        groupCategories.kind,
        groupCategories.key,
      ],
      set: {
        name: "Drogerie",
        icon: "spray-can",
        color: "teal",
        hidden: false,
      },
    });
  });

  it("refuses a visible custom category when 30 others are visible", async () => {
    asMember();
    otherCustomRows(40, 30);

    await expect(caller.save(drogerie)).resolves.toMatchObject({
      success: false,
      error: {
        type: "ValidationError",
        details: { messageKey: "categorySettings.errors.limitReached" },
      },
    });
    expect(fakeDb.insert).not.toHaveBeenCalled();
  });

  it("lets a hidden custom category past the visible cap", async () => {
    asMember();
    otherCustomRows(40, 30);

    await expect(
      caller.save({ ...drogerie, hidden: true }),
    ).resolves.toMatchObject({ success: true });
  });

  it("keeps a hidden category out of the visible cap when an edit leaves hidden alone", async () => {
    asMember();
    groupHolds([
      ...customRows(30, 30),
      { kind: "shopping", key: drogerie.key, parent: null, hidden: true },
    ]);
    const { groupId, kind, key } = drogerie;

    await expect(
      caller.save({ groupId, kind, key, color: "red" }),
    ).resolves.toMatchObject({ success: true });
    expect(upsert()?.onConflictDoUpdate?.[0]).toEqual({
      target: expect.anything(),
      set: { color: "red" },
    });
  });

  it("refuses a first save of a custom category that lacks name, icon or colour", async () => {
    asMember();
    otherCustomRows(0, 0);
    const { groupId, kind, key } = drogerie;

    await expect(
      caller.save({ groupId, kind, key, color: "red" }),
    ).resolves.toMatchObject({ success: false });
    expect(fakeDb.insert).not.toHaveBeenCalled();
  });

  it("refuses a hidden custom category once the set holds 200 rows", async () => {
    asMember();
    otherCustomRows(200, 0);

    await expect(
      caller.save({ ...drogerie, hidden: true }),
    ).resolves.toMatchObject({ success: false });
  });

  describe("subcategories", () => {
    const pets = "custom-0000beef";
    const bakery = {
      groupId: 3,
      kind: "expense-sub",
      key: custom,
      parent: "food-drinks",
      name: "Bäcker",
      description: "Brot, Brötchen",
      icon: "croissant",
    } satisfies SaveCategoryInput;
    const inFood = { kind: "expense-sub", parent: "food-drinks" };

    it("adds one to a built-in group with its group and description", async () => {
      asMember();
      groupHolds([]);

      await expect(caller.save(bakery)).resolves.toMatchObject({
        success: true,
      });
      expect(upsert()?.values?.[0]).toMatchObject({
        kind: "expense-sub",
        key: custom,
        parent: "food-drinks",
        description: "Brot, Brötchen",
      });
      expect(upsert()?.onConflictDoUpdate?.[0].set).toEqual({
        name: "Bäcker",
        description: "Brot, Brötchen",
        icon: "croissant",
      });
    });

    it("adds one to a custom group only while that group exists", async () => {
      asMember();
      groupHolds([]);
      await expect(
        caller.save({ ...bakery, parent: pets }),
      ).resolves.toMatchObject({ success: false });
      expect(fakeDb.insert).not.toHaveBeenCalled();

      groupHolds([{ kind: "expense", key: pets, parent: null, hidden: false }]);
      await expect(
        caller.save({ ...bakery, parent: pets }),
      ).resolves.toMatchObject({ success: true });
    });

    it("refuses a key a custom group already holds, and the other way round", async () => {
      asMember();
      groupHolds([
        { kind: "expense", key: custom, parent: null, hidden: false },
      ]);
      await expect(caller.save(bakery)).resolves.toMatchObject({
        success: false,
      });

      groupHolds([
        { kind: "expense-sub", key: pets, parent: "transport", hidden: false },
      ]);
      await expect(
        caller.save({
          groupId: 3,
          kind: "expense",
          key: pets,
          name: "Haustier",
          icon: "paw-print",
          color: "blue",
        }),
      ).resolves.toMatchObject({ success: false });
      expect(fakeDb.insert).not.toHaveBeenCalled();
    });

    it("refuses a new one without a group", async () => {
      asMember();
      groupHolds([]);
      const { parent: _parent, ...groupless } = bakery;

      await expect(caller.save(groupless)).resolves.toMatchObject({
        success: false,
      });
      expect(fakeDb.insert).not.toHaveBeenCalled();
    });

    it("counts the 20 visible ones per group, not across groups", async () => {
      asMember();
      groupHolds(customRows(20, 20, inFood));
      await expect(caller.save(bakery)).resolves.toMatchObject({
        success: false,
        error: {
          message: expect.stringContaining("20"),
          details: { messageKey: "categorySettings.errors.limitReached" },
        },
      });

      groupHolds(customRows(20, 20, inFood));
      await expect(
        caller.save({ ...bakery, parent: "transport" }),
      ).resolves.toMatchObject({ success: true });
    });

    it("never moves an existing one to another group", async () => {
      asMember();
      groupHolds([
        {
          kind: "expense-sub",
          key: custom,
          parent: "food-drinks",
          hidden: false,
        },
        ...customRows(20, 20, { kind: "expense-sub", parent: "transport" }),
      ]);

      await expect(
        caller.save({ ...bakery, parent: "transport", name: "Brot" }),
      ).resolves.toMatchObject({ success: true });
      expect(upsert()?.onConflictDoUpdate?.[0].set).toEqual({
        name: "Brot",
        description: "Brot, Brötchen",
        icon: "croissant",
      });
    });

    it("renames a built-in one and clears its description, without counting", async () => {
      asMember();
      fakeDb.select.mockReturnValue(queryChain([{ id: 3 }]));
      const coffee = {
        groupId: 3,
        kind: "expense-sub",
        key: "coffee",
      } as const;

      await caller.save({ ...coffee, name: "Kaffee", description: null });

      expect(upsert()?.values?.[0]).toMatchObject({
        kind: "expense-sub",
        key: "coffee",
        name: "Kaffee",
        description: null,
      });
      expect(upsert()?.values?.[0].parent).toBeUndefined();
      expect(fakeDb.select).toHaveBeenCalledTimes(1);
    });
  });

  it("overrides a built-in and resets it with nulls, without counting", async () => {
    asMember();
    fakeDb.select.mockReturnValue(queryChain([{ id: 3 }]));
    const dairy = { ...drogerie, key: "dairy" };

    await caller.save({ ...dairy, name: "Käse" });
    expect(upsert()?.values?.[0]).toMatchObject({ key: "dairy", name: "Käse" });

    await caller.save({ ...dairy, name: null, icon: null, color: null });
    expect(upsert()?.onConflictDoUpdate?.[0]).toMatchObject({
      set: { name: null, icon: null, color: null, hidden: false },
    });
    expect(fakeDb.select).toHaveBeenCalledTimes(2);
  });
});
