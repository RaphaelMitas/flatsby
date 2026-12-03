import type { Itemised } from "@flatsby/validators/itemised";

import { SITE_URL } from "~/app/_components/landing/content";

export const receiptSite = new URL(SITE_URL).host;

export const receiptPeriod = (
  { from, to }: Pick<Itemised, "from" | "to">,
  locale: Intl.LocalesArgument,
) =>
  new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).formatRange(new Date(from), new Date(to));

export const receiptBars = ({
  year,
  items,
  spending,
  chores,
}: Pick<Itemised, "year" | "items" | "spending" | "chores">) =>
  Array.from(
    `${year}${items.total}${spending.total}${chores.total}`
      .repeat(8)
      .slice(0, 40),
    (digit, index) => ({
      key: index,
      bar: (Number(digit) % 3) + 1,
      gap: (Number(digit) % 2) + 1,
    }),
  );

export const receiptUrl = (input: { groupId: number; timeZone: string }) =>
  `/api/itemised/receipt?${new URLSearchParams({
    groupId: String(input.groupId),
    timeZone: input.timeZone,
  })}`;
