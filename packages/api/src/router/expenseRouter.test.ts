import type { CreateExpenseInput } from "@flatsby/validators/expenses/schemas";
import type { CategoryRow } from "@flatsby/validators/group-categories";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { expenseCategoryGroups } from "@flatsby/validators/expenses/categories";

import { captureError } from "../lib/posthog";
import { classify } from "../utils/classify";
import { expenseRouter } from "./expenseRouter";
import { queryChain, sqlParams } from "./queryChain";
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
      expenses: { findFirst: vi.fn(), findMany: vi.fn() },
    },
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));
vi.mock("../utils/classify", () => ({ classify: vi.fn(async () => "other") }));
vi.mock("../lib/posthog", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/posthog")>()),
  captureError: vi.fn(),
}));

const custom = "custom-3f9a1c2e";
const rowless = "custom-0000beef";
const joinedOn = new Date("2026-01-01");

const member = {
  id: 1,
  groupId: 3,
  userId: testUser.id,
  placeholderName: null,
  role: "admin",
  joinedOn,
  isActive: true,
  user: { name: testUser.name, email: testUser.email, image: null },
};

const expense = (id: number, subcategory: string) => ({
  id,
  groupId: 3,
  description: "Shampoo",
  amountInCents: 1000,
  currency: "EUR",
  convertedAmountInCents: null,
  convertedCurrency: null,
  category: "other",
  subcategory,
  splitMethod: "equal",
  expenseDate: joinedOn,
  paidByGroupMemberId: 1,
  createdByGroupMemberId: 1,
  paidByGroupMember: member,
  createdByGroupMember: member,
  expenseSplits: [],
});

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  kind: "expense",
  key: custom,
  name: null,
  icon: null,
  color: null,
  hidden: false,
  ...overrides,
});

const callerWith = (headers?: Headers) =>
  expenseRouter.createCaller(testContext(testUser, headers));

const groupHasRows = (...keys: string[]) =>
  fakeDb.select.mockReturnValueOnce(queryChain(keys.map((key) => ({ key }))));

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.select.mockReset();
  fakeDb.insert.mockReset();
  fakeDb.update.mockReset();
  fakeDb.query.expenses.findFirst.mockReset();
  fakeDb.transaction.mockImplementation((run) => run(fakeDb));
  fakeDb.query.groups.findFirst.mockResolvedValue({
    id: 3,
    currency: "EUR",
    groupMembers: [member],
  });
});

describe("expense.getGroupExpenses", () => {
  const list = (headers?: Headers, category?: string) =>
    callerWith(headers).getGroupExpenses({ groupId: 3, category });

  const where = () =>
    sqlParams(fakeDb.query.expenses.findMany.mock.calls[0]?.[0]?.where);

  beforeEach(() => {
    fakeDb.query.expenses.findMany.mockResolvedValue([
      expense(1, custom),
      expense(2, rowless),
      expense(3, "gas"),
    ]);
  });

  it("shows an old app only built-in categories, without loading the rows", async () => {
    const result = await list(legacyExpoHeaders());

    expect(fakeDb.select).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: true,
      data: {
        items: [
          { subcategory: "other", category: "other" },
          { subcategory: "other", category: "other" },
          { subcategory: "gas", category: "transport" },
        ],
      },
    });
  });

  it("shows a capable client its custom key as its own group", async () => {
    groupHasRows(custom);

    await expect(list(capableExpoHeaders())).resolves.toMatchObject({
      data: {
        items: [
          { subcategory: custom, category: custom },
          { subcategory: "other", category: "other" },
          { subcategory: "gas", category: "transport" },
        ],
      },
    });
  });

  it("reports only values that are neither built-in nor custom-shaped", async () => {
    fakeDb.query.expenses.findMany.mockResolvedValue([
      expense(1, custom),
      expense(2, "groceries-old"),
    ]);
    groupHasRows();

    await list();

    expect(captureError).toHaveBeenCalledTimes(1);
    expect(captureError).toHaveBeenCalledWith(
      expect.objectContaining({
        additionalProperties: { expenseId: 2, rawValue: "groceries-old" },
      }),
    );
  });

  it("filters other for an old app as everything that is not built-in", async () => {
    await list(legacyExpoHeaders(), "other");

    expect(where()).not.toContain(custom);
    expect(where()).toContain("gas");
    expect(where()).not.toContain("other");
  });

  it("filters other for a capable client without the keys that have a row", async () => {
    groupHasRows(custom);

    await list(undefined, "other");

    expect(where()).toContain(custom);
    expect(where()).not.toContain(rowless);
  });

  it("keeps other itself in the other filter once the group renamed it", async () => {
    groupHasRows("other", custom);

    await list(undefined, "other");

    expect(where()).toContain(custom);
    expect(where()).not.toContain("other");
  });

  it("filters by a custom key", async () => {
    groupHasRows(custom);

    await list(undefined, custom);

    expect(where()).toContain(custom);
    expect(where()).not.toContain("gas");
  });
});

describe("expense.getExpense", () => {
  it.each([
    ["an old app", legacyExpoHeaders(), [custom], "other"],
    ["a capable client", capableExpoHeaders(), [custom], custom],
    ["a capable client without the row", capableExpoHeaders(), [], "other"],
  ])("shows %s the folded category", async (_name, headers, keys, shown) => {
    fakeDb.query.expenses.findFirst
      .mockResolvedValueOnce({
        ...expense(9, custom),
        group: { groupMembers: [{ userId: testUser.id, isActive: true }] },
      })
      .mockResolvedValueOnce(expense(9, custom));
    groupHasRows(...keys);

    await expect(
      callerWith(headers).getExpense({ expenseId: 9 }),
    ).resolves.toMatchObject({
      data: { subcategory: shown, category: shown },
    });
  });
});

describe("expense.createExpense", () => {
  const input = {
    groupId: 3,
    paidByGroupMemberId: 1,
    amountInCents: 1000,
    currency: "EUR",
    description: "Shampoo",
    expenseDate: joinedOn,
    splits: [{ groupMemberId: 1, amountInCents: 1000, percentage: null }],
    splitMethod: "equal",
  } satisfies CreateExpenseInput;

  const inserted = () => fakeDb.insert.mock.results[0]?.value.args.values[0];

  beforeEach(() => {
    fakeDb.insert.mockImplementation(() => queryChain([expense(9, custom)]));
  });

  it("stores a custom key as sent and returns other to an old app", async () => {
    await expect(
      callerWith(legacyExpoHeaders()).createExpense({
        ...input,
        subcategory: custom,
      }),
    ).resolves.toMatchObject({
      success: true,
      data: { subcategory: "other", category: "other" },
    });
    expect(inserted()).toMatchObject({ subcategory: custom, category: custom });
  });

  it("returns the custom key to a capable client when the row exists", async () => {
    groupHasRows(custom);

    await expect(
      callerWith(capableExpoHeaders()).createExpense({
        ...input,
        subcategory: custom,
      }),
    ).resolves.toMatchObject({
      data: { subcategory: custom, category: custom },
    });
  });

  it("offers the model the visible subcategories under the group's names", async () => {
    fakeDb.select.mockReturnValueOnce(
      queryChain([
        row({ key: "transport", name: "Auto" }),
        row({ key: "food-drinks", hidden: true }),
        row({
          key: custom,
          name: "Drogerie",
          icon: "spray-can",
          color: "teal",
        }),
      ]),
    );
    groupHasRows(custom);

    await callerWith().createExpense(input);

    const options = vi.mocked(classify).mock.calls[0]?.[0].options ?? [];
    const ids = options.map(({ id }) => id);
    expect(ids).not.toContain("restaurant");
    expect(ids.slice(-2)).toEqual([custom, "other"]);
    expect(options).toContainEqual({ id: "gas", description: "Auto: Gas" });
    expect(options).toContainEqual({ id: custom, description: "Drogerie" });
  });

  it("files under other without asking the model when only other is visible", async () => {
    fakeDb.select.mockReturnValueOnce(
      queryChain(
        expenseCategoryGroups
          .filter((group) => group !== "other")
          .map((key) => row({ key, hidden: true })),
      ),
    );
    groupHasRows();

    await callerWith().createExpense(input);

    expect(classify).not.toHaveBeenCalled();
    expect(inserted()).toMatchObject({
      subcategory: "other",
      category: "other",
    });
  });
});

describe("expense.updateExpense", () => {
  const update = (headers: Headers) =>
    callerWith(headers).updateExpense({ expenseId: 9, subcategory: "other" });

  beforeEach(() => {
    fakeDb.query.expenses.findFirst.mockResolvedValue({
      ...expense(9, custom),
      group: { groupMembers: [{ userId: testUser.id, isActive: true }] },
    });
    fakeDb.select.mockReturnValueOnce(queryChain([{ groupMemberId: 1 }]));
    fakeDb.update.mockImplementation(() => queryChain(undefined));
  });

  const lockedRow = () =>
    fakeDb.select.mockReturnValueOnce(
      queryChain([
        { splitMethod: "equal", amountInCents: 1000, currency: "EUR" },
      ]),
    );

  it("keeps a custom key when an old app sends back the other it was shown", async () => {
    lockedRow();

    await expect(update(legacyExpoHeaders())).resolves.toMatchObject({
      success: true,
    });
    expect(fakeDb.update).not.toHaveBeenCalled();
  });

  it("moves an expense to other when a capable client picks it on a key with a row", async () => {
    groupHasRows(custom);
    lockedRow();

    await update(capableExpoHeaders());

    expect(fakeDb.update.mock.results[0]?.value.args.set[0]).toEqual({
      subcategory: "other",
      category: "other",
    });
  });
});
