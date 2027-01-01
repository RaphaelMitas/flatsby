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
  subcategoryExpoHeaders,
  testContext,
  testUser,
} from "./testContext";

const { fakeDb } = vi.hoisted(() => ({
  fakeDb: {
    query: {
      groups: { findFirst: vi.fn() },
      expenses: { findFirst: vi.fn(), findMany: vi.fn() },
      expenseSplits: { findMany: vi.fn() },
    },
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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
  parent: null,
  name: null,
  description: null,
  icon: null,
  color: null,
  hidden: false,
  ...overrides,
});

const callerWith = (headers?: Headers) =>
  expenseRouter.createCaller(testContext(testUser, headers));

const groupHolds = (...rows: CategoryRow[]) =>
  fakeDb.select.mockReturnValueOnce(queryChain(rows));

const groupHasRows = (...keys: string[]) =>
  groupHolds(...keys.map((key) => row({ key })));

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

  it("shows an old app only built-in categories", async () => {
    groupHasRows(custom);

    const result = await list(legacyExpoHeaders());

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
    groupHasRows(custom);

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

describe("a household's own subcategories", () => {
  const bakery = "custom-000000b1";
  const vet = "custom-000000b2";
  const household = () =>
    groupHolds(
      row({ key: custom, name: "Pets" }),
      row({ kind: "expense-sub", key: bakery, parent: "food-drinks" }),
      row({ kind: "expense-sub", key: vet, parent: custom }),
    );
  const list = (headers?: Headers, category?: string) =>
    callerWith(headers).getGroupExpenses({ groupId: 3, category });
  const where = () =>
    sqlParams(fakeDb.query.expenses.findMany.mock.calls[0]?.[0]?.where);

  beforeEach(() => {
    fakeDb.query.expenses.findMany.mockResolvedValue([
      expense(1, bakery),
      expense(2, vet),
    ]);
  });

  it.each([
    [
      "an app that knows subcategories",
      subcategoryExpoHeaders(),
      [bakery, vet],
    ],
    [
      "an app from before subcategories",
      capableExpoHeaders(),
      ["other-food-drinks", custom],
    ],
    [
      "an app from before custom categories",
      legacyExpoHeaders(),
      ["other-food-drinks", "other"],
    ],
  ])(
    "show %s the nearest thing it can read, in the right group",
    async (_name, headers, [first, second]) => {
      household();

      await expect(list(headers)).resolves.toMatchObject({
        data: {
          items: [
            { subcategory: first, category: "food-drinks" },
            {
              subcategory: second,
              category: second === "other" ? "other" : custom,
            },
          ],
        },
      });
    },
  );

  it("are found by their group's filter", async () => {
    household();
    await list(undefined, "food-drinks");
    expect(where()).toContain(bakery);
    expect(where()).not.toContain(vet);

    fakeDb.query.expenses.findMany.mockClear();
    household();
    await list(undefined, custom);
    expect(where()).toEqual(expect.arrayContaining([custom, vet]));
  });

  it("stay out of the other filter, also for an app that reads them as the rest of their group", async () => {
    household();

    await list(capableExpoHeaders(), "other");

    expect(where()).toEqual(expect.arrayContaining([custom, bakery, vet]));
  });

  it("file a new expense under their group", async () => {
    household();
    fakeDb.insert.mockImplementation(() => queryChain([expense(9, bakery)]));

    await expect(
      callerWith().createExpense({
        groupId: 3,
        paidByGroupMemberId: 1,
        amountInCents: 1000,
        currency: "EUR",
        description: "Brötchen",
        expenseDate: joinedOn,
        splits: [{ groupMemberId: 1, amountInCents: 1000, percentage: null }],
        splitMethod: "equal",
        subcategory: bakery,
      }),
    ).resolves.toMatchObject({
      data: { subcategory: bakery, category: "food-drinks" },
    });
    expect(fakeDb.insert.mock.results[0]?.value.args.values[0]).toMatchObject({
      subcategory: bakery,
      category: "food-drinks",
    });
  });

  it("survive an edit from an app that sent back the stand-in it was shown", async () => {
    fakeDb.query.expenses.findFirst.mockResolvedValue({
      ...expense(9, bakery),
      group: { groupMembers: [{ userId: testUser.id, isActive: true }] },
    });
    fakeDb.select.mockReturnValueOnce(queryChain([{ groupMemberId: 1 }]));
    household();
    fakeDb.select.mockReturnValueOnce(
      queryChain([
        { splitMethod: "equal", amountInCents: 1000, currency: "EUR" },
      ]),
    );
    fakeDb.update.mockImplementation(() => queryChain(undefined));

    await expect(
      callerWith(capableExpoHeaders()).updateExpense({
        expenseId: 9,
        subcategory: "other-food-drinks",
      }),
    ).resolves.toMatchObject({ success: true });
    expect(fakeDb.update).not.toHaveBeenCalled();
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
    groupHasRows(custom);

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

  const lockedRow = (splitMethod = "equal") =>
    fakeDb.select.mockReturnValueOnce(
      queryChain([{ splitMethod, amountInCents: 1000, currency: "EUR" }]),
    );

  it("keeps a custom key when an old app sends back the other it was shown", async () => {
    groupHasRows(custom);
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

  const splitOf = (amountInCents: number) => [
    { groupMemberId: 1, amountInCents, percentage: null },
  ];
  const seen = {
    amountInCents: 1000,
    currency: "EUR",
    splitMethod: "equal",
    splits: splitOf(1000),
  };
  const storedSplits = (ownAmountInCents = 0) => {
    fakeDb.query.expenseSplits.findMany.mockResolvedValue([
      {
        groupMemberId: 1,
        amountInCents: 1000,
        percentage: null,
        shares: null,
        ownAmountInCents,
      },
    ]);
    fakeDb.delete.mockReturnValue(queryChain(undefined));
    fakeDb.insert.mockReturnValue(queryChain(undefined));
  };

  it.each([
    ["the total", { ...seen, amountInCents: 900 }, 0],
    ["the converted amount", { ...seen, convertedAmountInCents: 9 }, 0],
    ["own things", seen, 249],
  ])(
    "refuses new amounts when somebody changed %s in the meantime",
    async (_, seenThen, ownAmountInCents) => {
      lockedRow();
      storedSplits(ownAmountInCents);

      const saved = await callerWith().updateExpense({
        expenseId: 9,
        amountInCents: 1200,
        splitMethod: "equal",
        splits: splitOf(1200),
        seen: seenThen,
      });

      expect(saved).toMatchObject({
        success: false,
        error: { type: "ConflictError" },
      });
      expect(fakeDb.update).not.toHaveBeenCalled();
    },
  );

  it("calls it a conflict when somebody who moved out was taken off meanwhile", async () => {
    lockedRow();
    storedSplits();
    const withMovedOut = [
      ...splitOf(500),
      { groupMemberId: 7, amountInCents: 500, percentage: null },
    ];

    const saved = await callerWith().updateExpense({
      expenseId: 9,
      amountInCents: 1000,
      splitMethod: "equal",
      splits: withMovedOut,
      seen: { ...seen, splits: withMovedOut },
    });

    expect(saved).toMatchObject({ error: { type: "ConflictError" } });
  });

  it("never takes a payer's membership from what the client says it saw", async () => {
    fakeDb.select.mockReturnValueOnce(queryChain([]));
    lockedRow();
    storedSplits();

    const saved = await callerWith().updateExpense({
      expenseId: 9,
      paidByGroupMemberId: 7,
      amountInCents: 1000,
      splitMethod: "equal",
      splits: splitOf(1000),
      seen: {
        ...seen,
        splits: [...splitOf(1000), { groupMemberId: 7, amountInCents: 0 }],
      },
    });

    expect(saved).toMatchObject({
      success: false,
      error: { type: "NotFoundError" },
    });
    expect(fakeDb.update).not.toHaveBeenCalled();
  });

  it("accepts amounts that are already stored, like a save repeated after a lost answer", async () => {
    lockedRow();
    storedSplits();

    const saved = await callerWith().updateExpense({
      expenseId: 9,
      amountInCents: 1000,
      splitMethod: "equal",
      splits: splitOf(1000),
      seen: { ...seen, amountInCents: 900, splits: splitOf(900) },
    });

    expect(saved).toMatchObject({ success: true });
  });

  it.each([
    ["keeps own things for an app that doesn't know them", undefined, 249],
    [
      "drops own things when the web saves fixed amounts",
      {
        ...seen,
        splitMethod: "custom",
        splits: [
          { groupMemberId: 1, amountInCents: 1000, ownAmountInCents: 249 },
        ],
      },
      undefined,
    ],
  ])("%s", async (_, seenThen, ownAmountInCents) => {
    lockedRow("custom");
    storedSplits(249);

    const saved = await callerWith().updateExpense({
      expenseId: 9,
      amountInCents: 1000,
      splitMethod: "custom",
      splits: splitOf(1000),
      seen: seenThen,
    });

    expect(saved).toMatchObject({
      success: true,
      data: { splits: [{ amountInCents: 1000, ownAmountInCents }] },
    });
  });

  it("lets a phone switch to shares that come to the same amounts", async () => {
    lockedRow();
    storedSplits();

    const saved = await callerWith().updateExpense({
      expenseId: 9,
      amountInCents: 1000,
      splitMethod: "shares",
      splits: [
        { groupMemberId: 1, amountInCents: 1000, percentage: null, shares: 2 },
      ],
    });

    expect(saved).toMatchObject({
      success: true,
      data: { splits: [{ amountInCents: 1000, shares: 2 }] },
    });
  });
});

describe("expense.getUsualNames", () => {
  const usualNames = () =>
    callerWith(capableExpoHeaders()).getUsualNames({ groupId: 3 });

  beforeEach(() => {
    groupHasRows(custom);
    fakeDb.query.expenses.findMany.mockResolvedValue([
      expense(1, custom),
      expense(2, "gas"),
    ]);
  });

  it("returns each name once with its newest category", async () => {
    expect(await usualNames()).toMatchObject({
      success: true,
      data: [{ name: "Shampoo", subcategory: custom }],
    });
  });

  it("refuses someone from outside the household", async () => {
    fakeDb.query.groups.findFirst.mockResolvedValue({
      id: 3,
      currency: "EUR",
      groupMembers: [{ ...member, userId: "someone-else" }],
    });
    expect(await usualNames()).toMatchObject({ success: false });
    expect(fakeDb.query.expenses.findMany).not.toHaveBeenCalled();
  });
});
