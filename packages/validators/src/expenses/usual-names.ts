import { z } from "zod/v4";

import { locales } from "@flatsby/i18n/locale";

import type { ExpenseSplit } from "./types";
import { emptySplit, isEvenSplit } from "./distribution";
import { expenseSplitSchema, splitMethodSchema } from "./schemas";

const SHOWN_NAMES = 3;
const MAX_NAMES = 50;
const MAX_NAME_LENGTH = 40;

export const usualNameSchema = z.object({
  name: z.string(),
  subcategory: z.string().optional(),
  amountInCents: z.number(),
  currency: z.string(),
  split: z
    .object({
      splitMethod: splitMethodSchema.extract(["percentage", "shares"]),
      splits: z.array(expenseSplitSchema),
    })
    .optional(),
});

export type UsualName = z.infer<typeof usualNameSchema>;

export interface PastExpense {
  description: string;
  subcategory: string;
  amountInCents: number;
  currency: string;
  splitMethod: string;
  paidByGroupMemberId: number;
  expenseSplits: ExpenseSplit[];
}

const plain = (name: string) => name.trim().toLowerCase();

const startsWithPart = (text: string, part: string) =>
  plain(text).startsWith(plain(part));

export const startsWithName = (typed: string, name: string) =>
  startsWithPart(typed, name) &&
  !/^[\p{L}\p{N}]/u.test(plain(typed).slice(plain(name).length));

const monthNames = locales.flatMap((locale) =>
  (["long", "short"] as const).flatMap((month) =>
    [{ month }, { month, day: "numeric" } as const].flatMap((options) => {
      const format = new Intl.DateTimeFormat(locale, options);
      return Array.from({ length: 12 }, (_, index) =>
        format
          .formatToParts(new Date(2026, index, 15))
          .filter((part) => part.type === "month")
          .map((part) => part.value.replace(".", "")),
      ).flat();
    }),
  ),
);

const MONTH_AT_THE_END = new RegExp(
  `\\s+((${monthNames.join("|")})\\.?(\\s+\\d{4})?|(0?[1-9]|1[0-2])[/.]\\d{4})$`,
  "iu",
);

const withoutMonth = (name: string) =>
  name.trim().replace(MONTH_AT_THE_END, "");

function rememberedSplit(
  { splitMethod, expenseSplits }: PastExpense,
  memberIds: number[],
  meId: number,
): UsualName["split"] {
  if (splitMethod !== "percentage" && splitMethod !== "shares") return;
  const ids = expenseSplits.map((s) => s.groupMemberId);
  if (isEvenSplit(splitMethod, expenseSplits) || !ids.includes(meId)) return;
  if (!ids.every((id) => memberIds.includes(id))) return;
  return {
    splitMethod,
    splits: expenseSplits.map(({ groupMemberId, percentage, shares }) => ({
      ...emptySplit(groupMemberId),
      percentage,
      shares,
    })),
  };
}

export function usualNames(
  newestFirst: PastExpense[],
  memberIds: number[],
  meId: number,
): UsualName[] {
  const byName = new Map<
    string,
    { newest: PastExpense; uses: number; split: UsualName["split"] }
  >();
  const mine = newestFirst.filter(
    (expense) =>
      expense.paidByGroupMemberId === meId ||
      expense.expenseSplits.some((split) => split.groupMemberId === meId),
  );
  for (const expense of mine) {
    const key = plain(withoutMonth(expense.description));
    if (!key || key.length > MAX_NAME_LENGTH) continue;
    const { newest = expense, uses = 0, split } = byName.get(key) ?? {};
    byName.set(key, {
      newest,
      uses: uses + 1,
      split: split ?? rememberedSplit(expense, memberIds, meId),
    });
  }
  return [...byName.values()]
    .sort((a, b) => b.uses - a.uses)
    .slice(0, MAX_NAMES)
    .map(({ newest, split }) => ({
      name: withoutMonth(newest.description),
      subcategory:
        newest.subcategory === "other" ? undefined : newest.subcategory,
      amountInCents: newest.amountInCents,
      currency: newest.currency,
      split,
    }));
}

export function matchingNames(
  names: UsualName[],
  {
    typed,
    amountInCents,
    currency,
    choseSplit,
  }: {
    typed: string;
    amountInCents: number;
    currency: string;
    choseSplit: boolean;
  },
): UsualName[] {
  const [written] = names
    .filter(({ name }) => startsWithName(typed, name))
    .sort((a, b) => b.name.length - a.name.length);
  const fit = (name: UsualName) =>
    2 *
      Number(name.name === written?.name || startsWithPart(name.name, typed)) +
    Number(name.amountInCents === amountInCents && name.currency === currency);
  return names
    .map((name) => (choseSplit ? { ...name, split: undefined } : name))
    .filter(({ name, split }) =>
      name === written?.name
        ? split !== undefined
        : plain(name).includes(plain(typed)),
    )
    .sort((a, b) => fit(b) - fit(a))
    .slice(0, SHOWN_NAMES);
}
