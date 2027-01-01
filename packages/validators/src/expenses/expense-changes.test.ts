import { describe, expect, it } from "vitest";

import type { ExpenseValues } from "./schemas";
import { expenseChanges } from "./expense-changes";

const opened: ExpenseValues = {
  paidByGroupMemberId: 1,
  amountInCents: 1000,
  currency: "EUR",
  description: "Rewe",
  subcategory: "groceries",
  expenseDate: new Date("2026-12-01"),
  splitMethod: "equal",
  splits: [{ groupMemberId: 1, amountInCents: 1000, percentage: null }],
};

describe("expenseChanges", () => {
  it("leaves the amounts out when only the name changed", () => {
    expect(
      expenseChanges(opened, {
        ...opened,
        description: "Edeka",
        expenseDate: new Date("2026-12-01"),
      }),
    ).toEqual({ details: { description: "Edeka" }, money: undefined });
  });

  it.each([
    ["the total", { amountInCents: 1200 }],
    ["only the converted amount", { convertedAmountInCents: 900 }],
  ])("sends all of the money when %s changed", (_, change) => {
    const { details, money } = expenseChanges(opened, { ...opened, ...change });
    expect(details).toEqual({});
    expect(money).toEqual({
      amountInCents: 1000,
      currency: "EUR",
      convertedAmountInCents: undefined,
      convertedCurrency: undefined,
      splitMethod: "equal",
      splits: opened.splits,
      ...change,
    });
  });
});
