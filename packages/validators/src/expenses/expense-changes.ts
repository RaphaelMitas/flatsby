import type { ExpenseValues, UpdateExpenseInput } from "./schemas";

type Money = NonNullable<UpdateExpenseInput["seen"]>;

export function isSameMoney(a: Money, b: Money): boolean {
  const told = (money: Money) =>
    JSON.stringify([
      money.amountInCents,
      money.currency,
      money.convertedAmountInCents ?? null,
      money.splitMethod,
      money.splits
        .map((s) =>
          [s.groupMemberId, s.amountInCents, s.ownAmountInCents ?? 0].join(),
        )
        .sort(),
    ]);
  return told(a) === told(b);
}

export function expenseChanges(
  before: Partial<Record<keyof ExpenseValues, unknown>>,
  after: ExpenseValues,
) {
  const isChanged = (key: keyof ExpenseValues) =>
    JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null);
  const { paidByGroupMemberId, description, subcategory, expenseDate } = after;
  const money = {
    amountInCents: after.amountInCents,
    currency: after.currency,
    convertedAmountInCents: after.convertedAmountInCents,
    convertedCurrency: after.convertedCurrency,
    splitMethod: after.splitMethod,
    splits: after.splits,
  };
  return {
    details: {
      ...(isChanged("paidByGroupMemberId") && { paidByGroupMemberId }),
      ...(isChanged("description") && { description }),
      ...(isChanged("subcategory") && { subcategory }),
      ...(isChanged("expenseDate") && { expenseDate }),
    },
    money:
      isChanged("amountInCents") ||
      isChanged("currency") ||
      isChanged("convertedAmountInCents") ||
      isChanged("splitMethod") ||
      isChanged("splits")
        ? money
        : undefined,
  };
}
