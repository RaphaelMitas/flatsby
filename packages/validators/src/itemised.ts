import type { Translate } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import type { Weekday } from "./calendar";
import type { CategoryId } from "./categories";
import {
  addDays,
  daysBetween,
  daysInMonth,
  DEFAULT_TIME_ZONE,
  formatCalendarDate,
  ianaTimeZoneSchema,
  weekdays,
} from "./calendar";
import { categoryIdSchema, isCategoryId } from "./categories";
import { expenseCategoryGroups } from "./expenses/categories";
import { formatCurrencyFromCents } from "./expenses/formatting";
import { sum } from "./home";

export const itemisedQuestions = ["items", "spent", "chores"] as const;
export const itemisedQuestionSchema = z.enum(itemisedQuestions);
export type ItemisedQuestion = z.infer<typeof itemisedQuestionSchema>;

export const guessScales: Record<
  ItemisedQuestion,
  { max: number; step: number }
> = {
  items: { max: 3000, step: 10 },
  spent: { max: 2_000_000, step: 5000 },
  chores: { max: 600, step: 5 },
};

export const itemisedInputSchema = z.object({
  groupId: z.number(),
  timeZone: ianaTimeZoneSchema.catch(DEFAULT_TIME_ZONE),
});

export const itemisedGuessInputSchema = z.object({
  groupId: z.number(),
  year: z.number().int(),
  question: itemisedQuestionSchema,
  value: z.number().int().min(0).max(guessScales.spent.max),
});
export type ItemisedGuessInput = z.infer<typeof itemisedGuessInputSchema>;

export const itemisedUseSchema = z.object({
  groupId: z.number(),
  action: z.enum(["finished", "shared"]),
});

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const namedItemSchema = z.object({ name: z.string(), at: z.string() });

export const heatSlots = ["0", "1", "2", "3", "4"] as const;
export type HeatSlot = (typeof heatSlots)[number];
const HEAT_SLOTS = heatSlots.length;

export const itemsYearSchema = z.object({
  total: z.number(),
  categories: z.array(
    z.object({ category: categoryIdSchema, total: z.number() }),
  ),
  top: z.array(z.object({ name: z.string(), total: z.number() })),
  heat: z.array(z.array(z.number())),
  medianMinutes: z.number().nullable(),
  longestOpen: z.object({ name: z.string(), since: dateSchema }).nullable(),
  fastest: z
    .object({ name: z.string(), added: z.string(), done: z.string() })
    .nullable(),
  first: namedItemSchema.extend({ done: z.boolean() }).nullable(),
  latest: namedItemSchema.extend({ done: z.boolean() }).nullable(),
});
export type ItemsYear = z.infer<typeof itemsYearSchema>;

const spendingCategoriesSchema = z.array(
  z.object({ category: z.enum(expenseCategoryGroups), total: z.number() }),
);

export const itemisedSnapshotSchema = z.object({
  from: dateSchema,
  to: dateSchema,
  currency: z.string(),
  items: itemsYearSchema,
  spending: z.object({
    total: z.number(),
    count: z.number(),
    settlements: z.number(),
    categories: spendingCategoriesSchema,
    shares: z.record(z.string(), z.number()),
  }),
  chores: z.object({
    total: z.number(),
    days: z.record(z.string(), z.number()),
    titles: z.array(z.object({ title: z.string(), total: z.number() })),
  }),
});
export type ItemisedSnapshot = z.infer<typeof itemisedSnapshotSchema>;

export const itemisedGuessSchema = z.object({
  question: itemisedQuestionSchema,
  groupMemberId: z.number(),
  value: z.number().nullable(),
});
export type ItemisedGuess = z.infer<typeof itemisedGuessSchema>;

export const itemisedSchema = itemisedSnapshotSchema.extend({
  year: z.number(),
  spending: itemisedSnapshotSchema.shape.spending
    .omit({ shares: true })
    .extend({ yourShare: z.number() }),
  guesses: z.array(itemisedGuessSchema),
});
export type Itemised = z.infer<typeof itemisedSchema>;

export function itemisedYearOn(today: string) {
  const year = Number(today.slice(0, 4));
  const month = today.slice(5, 7);
  if (month === "12") return year;
  if (month === "01") return year - 1;
  return null;
}

export const itemisedPeriod = (year: number, today: string) => {
  const end = `${year}-12-31`;
  return { from: `${year}-01-01`, to: today < end ? today : end };
};

export const heatSlotOf = (hour: number) =>
  hour >= 22 || hour < 6 ? 4 : Math.floor((hour - 6) / 4);

export function heatOf(
  rows: { weekday: number; hour: number; total: number }[],
) {
  const heat = weekdays.map(() => new Array<number>(HEAT_SLOTS).fill(0));
  for (const { weekday, hour, total } of rows) {
    const day = heat[weekday - 1];
    const slot = heatSlotOf(hour);
    if (day) day[slot] = (day[slot] ?? 0) + total;
  }
  return heat;
}

export const categoryTotals = (
  rows: { category: string | null; total: number }[],
) => {
  const totals = new Map<CategoryId, number>();
  for (const { category, total } of rows) {
    const id = category && isCategoryId(category) ? category : "other";
    totals.set(id, (totals.get(id) ?? 0) + total);
  }
  return [...totals]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
};

export const withRest = <Row extends { total: number }>(
  rows: Row[],
  shown: number,
) => ({
  shown: rows.length > shown + 1 ? rows.slice(0, shown) : rows,
  rest:
    rows.length > shown + 1
      ? sum(rows.slice(shown).map((row) => row.total))
      : 0,
});

export type WgType =
  | { kind: "nightOwls"; share: number }
  | { kind: "lastMinute"; minutes: number }
  | { kind: "crew"; weekday: Weekday; slot: HeatSlot; share: number }
  | { kind: "littleAndOften" };

const NIGHT_OWL_SHARE = 0.2;
const LAST_MINUTE_MINUTES = 90;
const CREW_DAY_SHARE = 0.25;

export function wgTypeOf({ heat, medianMinutes }: ItemsYear): WgType {
  const total = sum(heat.flat());
  if (total === 0) return { kind: "littleAndOften" };
  const night = sum(heat.map((day) => day[HEAT_SLOTS - 1] ?? 0));
  if (night / total >= NIGHT_OWL_SHARE)
    return { kind: "nightOwls", share: night / total };
  if (medianMinutes !== null && medianMinutes <= LAST_MINUTE_MINUTES)
    return {
      kind: "lastMinute",
      minutes: Math.max(1, Math.round(medianMinutes)),
    };
  const dayTotals = heat.map((day) => sum(day));
  const peakDay = dayTotals.indexOf(Math.max(...dayTotals));
  const share = (dayTotals[peakDay] ?? 0) / total;
  const peakSlots = heat[peakDay] ?? [];
  if (share < CREW_DAY_SHARE) return { kind: "littleAndOften" };
  return {
    kind: "crew",
    weekday: weekdays[peakDay] ?? "sa",
    slot: heatSlots[peakSlots.indexOf(Math.max(...peakSlots))] ?? "0",
    share,
  };
}

export const itemisedSlides = [
  "cover",
  "guessItems",
  "items",
  "anthem",
  "type",
  "wait",
  "guessSpent",
  "money",
  "guessChores",
  "chores",
  "bookends",
  "receipt",
] as const;
export type ItemisedSlide = (typeof itemisedSlides)[number];

const MIN_ITEMS = 30;
const MIN_ITEMS_FOR_TYPE = 50;
const MIN_ANTHEM = 4;
const MIN_LONGEST_WAIT_DAYS = 14;
const MIN_EXPENSES = 10;
const MIN_CHORES = 20;
const MIN_CONTENT_SLIDES = 3;

export const longestWaitDays = ({
  items,
  to,
}: Pick<Itemised, "items" | "to">) =>
  items.longestOpen ? daysBetween(items.longestOpen.since, to) - 1 : 0;

export const hasLongestWait = (itemised: Pick<Itemised, "items" | "to">) =>
  longestWaitDays(itemised) >= MIN_LONGEST_WAIT_DAYS;

export function slidesOf(itemised: Itemised): ItemisedSlide[] | null {
  const { items, spending, chores } = itemised;
  const hasItems = items.total >= MIN_ITEMS;
  const shown: Record<ItemisedSlide, boolean> = {
    cover: true,
    guessItems: hasItems,
    items: hasItems,
    anthem: (items.top[0]?.total ?? 0) >= MIN_ANTHEM,
    type: items.total >= MIN_ITEMS_FOR_TYPE,
    wait: hasLongestWait(itemised) || (hasItems && items.fastest !== null),
    guessSpent: spending.count >= MIN_EXPENSES,
    money: spending.count >= MIN_EXPENSES,
    guessChores: chores.total >= MIN_CHORES,
    chores: chores.total >= MIN_CHORES,
    bookends: hasItems && items.first !== null && items.latest !== null,
    receipt: true,
  };
  const slides = itemisedSlides.filter((slide) => shown[slide]);
  const content = slides.filter(
    (slide) =>
      slide !== "cover" && slide !== "receipt" && !slide.startsWith("guess"),
  );
  return content.length >= MIN_CONTENT_SLIDES ? slides : null;
}

export const truthOf = (itemised: Itemised, question: ItemisedQuestion) =>
  question === "items"
    ? itemised.items.total
    : question === "spent"
      ? itemised.spending.total
      : itemised.chores.total;

export const guessesFor = (itemised: Itemised, question: ItemisedQuestion) =>
  itemised.guesses.filter((guess) => guess.question === question);

export function closestGuess(guesses: ItemisedGuess[], truth: number) {
  let closest: ItemisedGuess | undefined;
  for (const guess of guesses) {
    if (guess.value === null) continue;
    if (
      !closest ||
      Math.abs(guess.value - truth) < Math.abs((closest.value ?? 0) - truth)
    )
      closest = guess;
  }
  return closest?.groupMemberId;
}

export const yourGuess = (
  itemised: Itemised,
  question: ItemisedQuestion,
  groupMemberId: number,
) =>
  guessesFor(itemised, question).find(
    (guess) => guess.groupMemberId === groupMemberId,
  );

export const choreMonths = ({
  year,
  chores,
}: Pick<Itemised, "year" | "chores">) =>
  Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    return Array.from(
      { length: daysInMonth(month) },
      (_, day) =>
        chores.days[`${month}-${String(day + 1).padStart(2, "0")}`] ?? 0,
    );
  });

const A_MONDAY = "2024-01-01";

export const weekdayName = (
  weekday: Weekday,
  locale: Intl.LocalesArgument,
  width: "long" | "short" = "long",
) =>
  formatCalendarDate(addDays(A_MONDAY, weekdays.indexOf(weekday)), locale, {
    weekday: width,
  });

export const formatWholeCurrency = (
  cents: number,
  currency: string,
  locale: Intl.LocalesArgument,
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Math.round(cents / 100));

export const formatGuess = (
  question: ItemisedQuestion,
  value: number,
  currency: string,
  locale: Intl.LocalesArgument,
) =>
  question === "spent"
    ? formatWholeCurrency(value, currency, locale)
    : value.toLocaleString(locale);

const sameItem = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export const bookendsMatch = ({ first, latest }: ItemsYear) =>
  first !== null && latest !== null && sameItem(first.name, latest.name);

export interface ReceiptLine {
  label: string;
  value: string;
  indent?: boolean;
  total?: boolean;
}

export function describeWgType(
  type: WgType,
  t: Translate,
  locale: Intl.LocalesArgument,
) {
  switch (type.kind) {
    case "crew":
      return t("itemised.type.crew", {
        day: weekdayName(type.weekday, locale),
        slot: t(`itemised.type.slots.${type.slot}`),
      });
    case "nightOwls":
      return t("itemised.type.nightOwls");
    case "lastMinute":
      return t("itemised.type.lastMinute");
    case "littleAndOften":
      return t("itemised.type.littleAndOften");
  }
}

export function receiptLines(
  itemised: Itemised,
  slides: ItemisedSlide[],
  t: Translate,
  locale: Intl.LocalesArgument,
): ReceiptLine[] {
  const has = (slide: ItemisedSlide) => slides.includes(slide);
  const { items, spending, chores } = itemised;
  const lines: ReceiptLine[] = [];
  if (has("items"))
    lines.push({
      label: t("itemised.receipt.ticked"),
      value: items.total.toLocaleString(locale),
    });
  if (has("anthem"))
    for (const { name, total } of items.top.slice(0, 3))
      lines.push({
        label: name,
        value: t("itemised.times", { count: total }),
        indent: true,
      });
  if (has("money")) {
    lines.push({
      label: t("itemised.receipt.spent"),
      value: formatCurrencyFromCents({
        cents: spending.total,
        currency: itemised.currency,
        locale,
      }),
    });
    if (spending.settlements > 0)
      lines.push({
        label: t("itemised.receipt.settled"),
        value: t("itemised.times", { count: spending.settlements }),
      });
  }
  if (has("chores"))
    lines.push({
      label: t("itemised.receipt.chores"),
      value: chores.total.toLocaleString(locale),
    });
  if (items.longestOpen && hasLongestWait(itemised))
    lines.push(
      {
        label: t("itemised.receipt.longestWait"),
        value: t("itemised.receipt.days", { count: longestWaitDays(itemised) }),
      },
      { label: items.longestOpen.name, value: "", indent: true },
    );
  if (has("type"))
    lines.push({
      label: t("itemised.receipt.type"),
      value: describeWgType(wgTypeOf(items), t, locale),
    });
  lines.push({
    label: t("itemised.receipt.total"),
    value: t("itemised.receipt.oneYear"),
    total: true,
  });
  return lines;
}

export const receiptText = (
  title: string,
  lines: ReceiptLine[],
  footer: string,
  width = 32,
) =>
  [
    title,
    "-".repeat(width),
    ...lines.map(({ label, value, indent }) => {
      const left = `${indent ? "  " : ""}${label}`.toUpperCase();
      const right = value.toUpperCase();
      const gap = Math.max(1, width - left.length - right.length);
      return `${left}${" ".repeat(gap)}${right}`;
    }),
    "-".repeat(width),
    footer,
  ].join("\n");
