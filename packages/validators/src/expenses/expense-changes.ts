import type { UpdateExpenseInput } from "./schemas";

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
