import { addDays } from "../calendar";
import { distributeShareAmounts } from "./distribution";

export const isExchangeRateFinal = (day: string, fetchedAt: number) =>
  fetchedAt >= Date.parse(`${addDays(day, 1)}T00:00:00Z`);

export function centsToDecimal(cents: number): number {
  return cents / 100;
}

export function decimalToCents(decimal: number): number {
  return Math.round(decimal * 100);
}

type DecimalMark = "." | ",";

export const MAX_CENTS = 2_147_483_647;
const THOUSAND_IN_CENTS = 100_000;

const PLAIN = /^\d*(?:[.,]\d{0,2})?/;
const GROUPED_BY_DOTS = /^\d{1,3}(?:\.\d{3})*(?:\.\d{0,3}|,\d{0,2})/;
const GROUPED_BY_COMMAS = /^\d{1,3}(?:,\d{3})*(?:,\d{0,3}|\.\d{0,2})/;

export function moneyText(typed: string, max = MAX_CENTS): string {
  const notations =
    max < THOUSAND_IN_CENTS
      ? [PLAIN]
      : [PLAIN, GROUPED_BY_DOTS, GROUPED_BY_COMMAS];
  return typed
    .replace(/[^\d.,+]/g, "")
    .replace(/^\++|\+(?=\+)/g, "")
    .split("+")
    .map((amount) =>
      notations
        .map((notation) => notation.exec(amount)?.[0] ?? "")
        .reduce((a, b) => (b.length > a.length ? b : a)),
    )
    .join("+");
}

export function moneyTextToCents(
  text: string,
  decimalMark: DecimalMark,
): number {
  const thousandsMark = decimalMark === "," ? /\.(?=\d{3})/ : /,(?=\d{3})/;
  return text
    .split("+")
    .map((amount) =>
      amount
        .replace(/[.,]+$/, "")
        .replace(/[.,](?=.*[.,])/g, "")
        .replace(thousandsMark, "")
        .replace(",", ".")
        .replace(/(\.\d\d)\d+$/, "$1"),
    )
    .reduce((sum, amount) => sum + decimalToCents(Number(amount) || 0), 0);
}

export function rateBetween(cents: number, convertedCents: number): number {
  return convertedCents / cents;
}

export interface ConvertibleExpense {
  amountInCents: number;
  currency: string;
  convertedAmountInCents?: number | null;
  convertedCurrency?: string | null;
  expenseSplits: { groupMemberId: number; amountInCents: number }[];
}

export function inLedgerCurrency({
  amountInCents,
  currency,
  convertedAmountInCents,
  convertedCurrency,
  expenseSplits,
}: ConvertibleExpense): Pick<
  ConvertibleExpense,
  "amountInCents" | "currency" | "expenseSplits"
> {
  if (convertedAmountInCents == null || convertedCurrency == null) {
    return { amountInCents, currency, expenseSplits };
  }
  const shares = distributeShareAmounts(
    expenseSplits
      .map((split) => ({
        groupMemberId: split.groupMemberId,
        shares: split.amountInCents,
      }))
      .sort((a, b) => a.groupMemberId - b.groupMemberId),
    convertedAmountInCents,
    0,
  );
  return {
    amountInCents: convertedAmountInCents,
    currency: convertedCurrency,
    expenseSplits: expenseSplits.map(({ groupMemberId }) => ({
      groupMemberId,
      amountInCents:
        shares.find((share) => share.groupMemberId === groupMemberId)
          ?.amountInCents ?? 0,
    })),
  };
}

interface ConversionGroup {
  currency: string;
  convertAutomatically: boolean | null;
}

export function isLeftUnconverted(
  expense: Pick<ConvertibleExpense, "currency" | "convertedCurrency"> & {
    splitMethod: string;
  },
  group: ConversionGroup,
): boolean {
  return (
    group.convertAutomatically === true &&
    expense.splitMethod !== "settlement" &&
    expense.convertedCurrency == null &&
    expense.currency !== group.currency
  );
}

export function undecidedDebtCurrencies(
  group: ConversionGroup & { thisGroupMember: { role: string } },
  balances: { currency: string }[],
): string[] | undefined {
  return group.thisGroupMember.role === "admin" &&
    group.convertAutomatically === null &&
    balances.length > 1
    ? balances.map(({ currency }) => currency)
    : undefined;
}
