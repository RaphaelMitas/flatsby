import type { MessageKey } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import { msg } from "@flatsby/i18n/message-key";

import type { ConvertibleExpense } from "./conversion";
import type { ExpenseValues } from "./schemas";
import type { ExpenseSplit, SplitMethod } from "./types";
import { centsToDecimal, inLedgerCurrency } from "./conversion";
import {
  distributeEqualAfterOwn,
  distributeEqualAmounts,
  distributePercentageAmounts,
  distributeShareAmounts,
  emptySplit,
  ownAmountTotal,
  sharesRest,
} from "./distribution";
import { formatCurrencyFromCents } from "./formatting";
import { expenseSchemaWithValidateSplits, splitMethodSchema } from "./schemas";
import { MAX_SHARES } from "./types";
import { validateSplits } from "./validation";

interface SplitMessage {
  key: MessageKey;
  values?: Record<string, string | number>;
}

interface SplitMoney {
  currency: string;
  locale: Intl.LocalesArgument;
}

const editableSplitMethodSchema = splitMethodSchema.exclude(["settlement"]);

export type EditableSplitMethod = z.infer<typeof editableSplitMethodSchema>;

export function editableSplitMethod(
  method: string | undefined,
  splits: Pick<ExpenseSplit, "ownAmountInCents">[] = [],
): EditableSplitMethod {
  if (method === "custom" && ownAmountTotal(splits) > 0) return "equal";
  return editableSplitMethodSchema.safeParse(method).data ?? "equal";
}

export const expenseFormSchema = z.preprocess((values: ExpenseValues) => {
  const splits = finalizeSplits(
    editableSplitMethod(values.splitMethod),
    values.splits,
    values.amountInCents,
  );
  return {
    ...values,
    splitMethod: ownAmountTotal(splits) > 0 ? "custom" : values.splitMethod,
    splits,
  };
}, expenseSchemaWithValidateSplits);

export function splitsForTotal(
  method: EditableSplitMethod,
  splits: ExpenseSplit[],
  totalAmountCents: number,
): ExpenseSplit[] {
  switch (method) {
    case "equal":
      return distributeEqualAfterOwn(splits, totalAmountCents);
    case "percentage":
      return distributePercentageAmounts(splits, totalAmountCents);
    case "shares":
      return distributeShareAmounts(splits, totalAmountCents, 1);
    case "custom":
      return splits.map((s) => ({
        groupMemberId: s.groupMemberId,
        amountInCents: s.amountInCents,
        percentage: null,
      }));
  }
}

function finalizeSplits(
  method: SplitMethod,
  splits: ExpenseSplit[],
  totalAmountCents: number,
): ExpenseSplit[] {
  if (method === "equal" || method === "shares") {
    return splitsForTotal(method, splits, totalAmountCents);
  }
  if (method === "percentage") {
    return splitsForTotal(
      method,
      splits.filter((s) => s.percentage),
      totalAmountCents,
    );
  }
  return splitsForTotal(
    "custom",
    splits.filter((s) => s.amountInCents > 0),
    totalAmountCents,
  );
}

function isTypedMethod(method: EditableSplitMethod): boolean {
  return method === "custom" || method === "percentage";
}

function splitGoal(
  method: EditableSplitMethod,
  totalAmountCents: number,
): number {
  return method === "percentage" ? 10000 : totalAmountCents;
}

function typedValue(method: EditableSplitMethod, split: ExpenseSplit): number {
  return method === "percentage"
    ? (split.percentage ?? 0)
    : split.amountInCents;
}

function formatSplitEntry({
  method,
  value,
  currency,
  locale,
}: SplitMoney & { method: EditableSplitMethod; value: number }): string {
  return method === "percentage"
    ? new Intl.NumberFormat(locale, {
        style: "percent",
        maximumFractionDigits: 2,
      }).format(value / 10000)
    : formatCurrencyFromCents({ cents: value, currency, locale });
}

export function splitRemaining(
  method: EditableSplitMethod,
  splits: ExpenseSplit[],
  totalAmountCents: number,
): number {
  if (method === "equal") {
    const rest = totalAmountCents - ownAmountTotal(splits);
    return splits.some(sharesRest) ? Math.min(rest, 0) : rest;
  }
  if (!isTypedMethod(method)) return 0;
  return (
    splitGoal(method, totalAmountCents) -
    splits.reduce((sum, s) => sum + typedValue(method, s), 0)
  );
}

export function restShares(
  method: EditableSplitMethod,
  splits: ExpenseSplit[],
  totalAmountCents: number,
): Map<number, number> {
  const remaining = splitRemaining(method, splits, totalAmountCents);
  if (remaining <= 0) return new Map();
  const open = splits.filter((s) => typedValue(method, s) === 0);
  const targets = open.length > 0 ? open : splits;
  return new Map(
    distributeEqualAmounts(
      targets.map((s) => s.groupMemberId),
      remaining,
    ).map((share) => [share.groupMemberId, share.amountInCents]),
  );
}

export function splitState({
  method,
  splits: storedSplits,
  totalAmountCents,
  currency,
  locale,
}: SplitMoney & {
  method: EditableSplitMethod;
  splits: ExpenseSplit[];
  totalAmountCents: number;
}) {
  const splits = splitsForTotal(method, storedSplits, totalAmountCents);
  const validation = validateSplits({ splits, totalAmountCents, method });
  const remaining = splitRemaining(method, splits, totalAmountCents);
  const goal = splitGoal(method, totalAmountCents);
  const left: SplitMessage = {
    key:
      remaining > 0
        ? msg("expenses.splitLeft")
        : method === "equal"
          ? msg("expenses.splitOwnOver")
          : msg("expenses.splitOver"),
    values: {
      amount: formatSplitEntry({
        method,
        value: Math.abs(remaining),
        currency,
        locale,
      }),
    },
  };
  return {
    splits,
    validation,
    goal,
    isTyped: isTypedMethod(method),
    progress:
      goal > 0 ? Math.min(Math.max((goal - remaining) / goal, 0), 1) * 100 : 0,
    problem: validation.isValid
      ? undefined
      : splits.length > 0 && remaining !== 0
        ? left
        : validation.error,
    participants: finalizeSplits(method, splits, totalAmountCents),
  };
}

function splitsWithRest(
  method: EditableSplitMethod,
  splits: ExpenseSplit[],
  totalAmountCents: number,
): ExpenseSplit[] {
  const shares = restShares(method, splits, totalAmountCents);
  return splits.map((s) => {
    const value = typedValue(method, s) + (shares.get(s.groupMemberId) ?? 0);
    return method === "percentage"
      ? { ...s, percentage: value }
      : { ...s, amountInCents: value };
  });
}

function splitsWithMemberToggled(
  splits: ExpenseSplit[],
  memberId: number,
): ExpenseSplit[] {
  const toggled = splits.find((s) => s.groupMemberId === memberId);
  if (!toggled) return [...splits, emptySplit(memberId)];
  return toggled.ownAmountInCents
    ? splits.map((s) =>
        s === toggled ? { ...s, shares: sharesRest(s) ? 0 : null } : s,
      )
    : splits.filter((s) => s !== toggled);
}

function splitsWithOwnAmount(
  splits: ExpenseSplit[],
  memberId: number,
  ownAmountInCents: number,
): ExpenseSplit[] {
  const listed = splits.some((s) => s.groupMemberId === memberId)
    ? splits
    : [...splits, { ...emptySplit(memberId), shares: 0 }];
  return listed
    .map((s) => (s.groupMemberId === memberId ? { ...s, ownAmountInCents } : s))
    .filter((s) => sharesRest(s) || s.ownAmountInCents);
}

export function splitEditor({
  splits,
  getSplits,
  setSplits,
  method,
  onMethodChange,
  totalAmountCents,
  currency,
  locale,
  conversion,
  equalSplits: [equalSplits, keepEqualSplits] = [[], () => undefined],
}: SplitMoney & {
  splits: ExpenseSplit[];
  equalSplits?: [ExpenseSplit[], (splits: ExpenseSplit[]) => void];
  getSplits: () => ExpenseSplit[];
  setSplits: (splits: ExpenseSplit[]) => void;
  method: EditableSplitMethod;
  onMethodChange: (method: EditableSplitMethod) => void;
  totalAmountCents: number;
  conversion: Pick<
    ConvertibleExpense,
    "convertedAmountInCents" | "convertedCurrency"
  >;
}) {
  const update = (fn: (current: ExpenseSplit[]) => ExpenseSplit[]) =>
    setSplits(fn(getSplits()));
  const patch = (memberId: number, change: Partial<ExpenseSplit>) =>
    getSplits().map((s) =>
      s.groupMemberId === memberId ? { ...s, ...change } : s,
    );

  const state = splitState({
    method,
    splits,
    totalAmountCents,
    currency,
    locale,
  });
  const { validation, isTyped, problem } = state;
  const rest = restShares(method, state.splits, totalAmountCents);
  const canSplitRest = isTyped && rest.size > 0 && !validation.isValid;
  const ownTotal = ownAmountTotal(state.splits);
  const totalShares = state.splits.reduce((sum, s) => sum + (s.shares ?? 0), 0);
  const ledger = inLedgerCurrency({
    amountInCents: totalAmountCents,
    currency,
    ...conversion,
    expenseSplits: state.splits,
  });
  const showsConverted = ledger.currency !== currency && validation.isValid;
  const total = formatSplitEntry({
    method,
    value: state.goal,
    currency,
    locale,
  });
  const money = (cents: number) =>
    formatCurrencyFromCents({ cents, currency, locale });
  const status: {
    primary: SplitMessage;
    secondary?: SplitMessage;
    tone: "default" | "destructive" | "success";
  } = problem
    ? {
        primary: problem,
        secondary:
          isTyped && state.splits.length > 0
            ? { key: msg("expenses.splitOfTotal"), values: { total } }
            : undefined,
        tone: canSplitRest ? "default" : "destructive",
      }
    : isTyped
      ? {
          primary: { key: msg("expenses.splitAddsUp"), values: { total } },
          tone: "success",
        }
      : ownTotal > 0 && method === "equal"
        ? {
            primary: {
              key:
                ownTotal === totalAmountCents
                  ? msg("expenses.splitOnlyOwn")
                  : msg("expenses.splitAfterOwn"),
              values: { amount: money(ownTotal) },
            },
            tone: "default",
          }
        : {
            primary:
              method === "shares"
                ? {
                    key: msg("expenses.sharesCount"),
                    values: { count: totalShares },
                  }
                : {
                    key: msg("expenses.splitEach"),
                    values: {
                      amount: money(state.splits[0]?.amountInCents ?? 0),
                    },
                  },
            secondary: {
              key: msg("expenses.splitAmong"),
              values: { count: state.splits.length },
            },
            tone: "default",
          };

  return {
    ...state,
    status,
    canSplitRest,
    rows: new Map(
      state.splits.map((split, index) => {
        const amount = money(split.amountInCents);
        const converted = showsConverted
          ? formatCurrencyFromCents({
              cents: ledger.expenseSplits[index]?.amountInCents ?? 0,
              currency: ledger.currency,
              locale,
            })
          : undefined;
        return [
          split.groupMemberId,
          {
            split,
            amount,
            converted,
            detail:
              method === "equal"
                ? undefined
                : method === "custom"
                  ? converted
                  : [amount, converted].filter(Boolean).join(" · "),
            placeholder: centsToDecimal(
              rest.get(split.groupMemberId) ?? 0,
            ).toFixed(2),
          },
        ];
      }),
    ),
    changeMethod: (next: EditableSplitMethod) => {
      if (next === method) return;
      const equal = method === "equal" ? splits : equalSplits;
      keepEqualSplits(equal);
      const hasOwn = ownAmountTotal(equal) > 0;
      update((current) =>
        hasOwn && next === "equal"
          ? equal
          : hasOwn && next === "custom"
            ? splitsForTotal(
                next,
                splitsForTotal("equal", equal, totalAmountCents),
                totalAmountCents,
              )
            : current.map((s) => emptySplit(s.groupMemberId)),
      );
      onMethodChange(next);
    },
    toggleMember: (memberId: number) =>
      update((current) => splitsWithMemberToggled(current, memberId)),
    splitRest: () =>
      update((current) => splitsWithRest(method, current, totalAmountCents)),
    setPercentage: (memberId: number, percentage: number) =>
      setSplits(patch(memberId, { percentage })),
    setShares: (memberId: number, shares: number) =>
      setSplits(
        patch(memberId, {
          shares: Math.min(Math.max(shares, 0), MAX_SHARES),
        }),
      ),
    setAmount: (memberId: number, amountInCents: number) =>
      setSplits(patch(memberId, { amountInCents })),
    setOwnAmount: (memberId: number, ownAmountInCents: number) =>
      update((current) =>
        splitsWithOwnAmount(current, memberId, ownAmountInCents),
      ),
  };
}
