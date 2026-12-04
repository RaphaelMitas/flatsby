import type { Translate } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import type { Weekday } from "./calendar";
import type { CategoryId } from "./categories";
import type { ExpenseCategoryGroup } from "./expenses/categories";
import type { PersonLookup } from "./expenses/formatting";
import {
  daysBetween,
  daysInMonth,
  DEFAULT_TIME_ZONE,
  deviceTimeZone,
  formatCalendarDate,
  ianaTimeZoneSchema,
  weekdayName,
  weekdays,
} from "./calendar";
import { categoryIdSchema, shoppingCategoryColorKeys } from "./categories";
import {
  expenseCategoryGroupColorKeys,
  expenseCategoryGroups,
} from "./expenses/categories";
import { categoryFillOnDarkColorMap } from "./expenses/category-colors";
import {
  formatCurrencyFromCents,
  formatWholeCurrency,
} from "./expenses/formatting";
import { sum } from "./home";

const itemisedQuestions = ["items", "spent", "chores"] as const;
const itemisedQuestionSchema = z.enum(itemisedQuestions);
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

export const itemisedInput = (groupId: number) => ({
  groupId,
  timeZone: deviceTimeZone(),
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
type HeatSlot = (typeof heatSlots)[number];
const HEAT_SLOTS = heatSlots.length;

const itemsYearSchema = z.object({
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

const itemisedSnapshotSchema = z.object({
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

const itemisedGuessSchema = z.object({
  question: itemisedQuestionSchema,
  groupMemberId: z.number(),
  value: z.number().nullable(),
});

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

const heatSlotOf = (hour: number) =>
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

const LEGEND_ROWS = 3;

const legendRows = <Category extends string>(
  rows: { category: Category; total: number }[],
  shown = LEGEND_ROWS,
): { category: Category | "rest"; total: number }[] =>
  rows.length > shown + 1
    ? [
        ...rows.slice(0, shown),
        {
          category: "rest",
          total: sum(rows.slice(shown).map((row) => row.total)),
        },
      ]
    : rows;

const MAX_DOTS = 720;

export const waffleDots = <Category extends string>(
  rows: { category: Category; total: number }[],
  total: number,
) => {
  const perDot = Math.max(1, Math.ceil(total / MAX_DOTS));
  return rows.flatMap(({ category, total: count }) =>
    Array.from({ length: Math.round(count / perDot) }, (_, index) => ({
      key: `${category}-${index}`,
      category,
    })),
  );
};

type WgType =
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

const itemisedSlides = [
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

const hasItems = ({ items }: Pick<Itemised, "items">) =>
  items.total >= MIN_ITEMS;

export function longestWait({ items, to }: Pick<Itemised, "items" | "to">) {
  if (!items.longestOpen) return null;
  const days = daysBetween(items.longestOpen.since, to) - 1;
  return days >= MIN_LONGEST_WAIT_DAYS
    ? { name: items.longestOpen.name, days }
    : null;
}

export const fastestRescue = (itemised: Pick<Itemised, "items">) =>
  hasItems(itemised) ? itemised.items.fastest : null;

export const guessQuestionOf: Partial<Record<ItemisedSlide, ItemisedQuestion>> =
  { guessItems: "items", guessSpent: "spent", guessChores: "chores" };

export function slidesOf(itemised: Itemised): ItemisedSlide[] | null {
  const { items, spending, chores } = itemised;
  const withItems = hasItems(itemised);
  const shown: Record<ItemisedSlide, boolean> = {
    cover: true,
    guessItems: withItems,
    items: withItems,
    anthem: (items.top[0]?.total ?? 0) >= MIN_ANTHEM,
    type: items.total >= MIN_ITEMS_FOR_TYPE,
    wait: longestWait(itemised) !== null || fastestRescue(itemised) !== null,
    guessSpent: spending.count >= MIN_EXPENSES,
    money: spending.count >= MIN_EXPENSES,
    guessChores: chores.total >= MIN_CHORES,
    chores: chores.total >= MIN_CHORES,
    bookends: withItems && items.first !== null && items.latest !== null,
    receipt: true,
  };
  const slides = itemisedSlides.filter((slide) => shown[slide]);
  const content = slides.filter(
    (slide) =>
      slide !== "cover" && slide !== "receipt" && !guessQuestionOf[slide],
  );
  return content.length >= MIN_CONTENT_SLIDES ? slides : null;
}

export const truthOf = (itemised: Itemised, question: ItemisedQuestion) =>
  question === "items"
    ? itemised.items.total
    : question === "spent"
      ? itemised.spending.total
      : itemised.chores.total;

const guessesFor = (itemised: Itemised, question: ItemisedQuestion) =>
  itemised.guesses.filter((guess) => guess.question === question);

export const MOTION = {
  easing: [0.22, 1, 0.36, 1],
  enter: 560,
  stagger: 90,
  rise: 18,
  countUp: 1100,
  grow: 900,
  print: 1600,
} as const;

export const easeOutQuint = (progress: number) => 1 - (1 - progress) ** 5;

export const LIVE_GUESSES_MS = 4000;
export const WAIT_BAR_SHARES = { longest: 1, fastest: 0.03 };
export const SLIDE_TAP_GUARD_MS = 400;
const GUESS_HEADROOM = 1.1;

export const guessStart = (question: ItemisedQuestion) => {
  const { max, step } = guessScales[question];
  return Math.round((max * 0.3) / step) * step;
};

interface PlacedGuess {
  groupMemberId: number;
  value: number;
}

export function placedGuesses(
  itemised: Itemised,
  question: ItemisedQuestion,
): PlacedGuess[] | null {
  const placed: PlacedGuess[] = [];
  for (const { groupMemberId, value } of guessesFor(itemised, question)) {
    if (value === null) return null;
    placed.push({ groupMemberId, value });
  }
  return placed.sort((a, b) => a.value - b.value);
}

const CROWDED_LABELS = 0.25;
export const GUESS_LABEL_WIDTH = 0.24;

const labelAnchor = (at: number) =>
  Math.min(Math.max(at, GUESS_LABEL_WIDTH / 2), 1 - GUESS_LABEL_WIDTH / 2);

export function guessLine(itemised: Itemised, question: ItemisedQuestion) {
  const guesses = placedGuesses(itemised, question);
  if (!guesses || guesses.length === 0) return null;
  const truth = truthOf(itemised, question);
  const top =
    Math.max(truth, ...guesses.map(({ value }) => value)) * GUESS_HEADROOM;
  const at = (value: number) => (top === 0 ? 0 : value / top);
  const marks: {
    groupMemberId: number;
    at: number;
    label: number;
    row: 0 | 1;
  }[] = [];
  for (const { groupMemberId, value } of guesses) {
    const previous = marks.at(-1);
    const crowded =
      previous !== undefined &&
      previous.row === 0 &&
      at(value) - previous.at < CROWDED_LABELS;
    marks.push({
      groupMemberId,
      at: at(value),
      label: labelAnchor(at(value)),
      row: crowded ? 1 : 0,
    });
  }
  return {
    truth: at(truth),
    truthLabel: labelAnchor(at(truth)),
    closest: closestGuess(guesses, truth),
    marks,
  };
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export function lockedInText(
  itemised: Itemised,
  question: ItemisedQuestion,
  me: number,
  person: PersonLookup,
  t: Translate,
) {
  const others = guessesFor(itemised, question)
    .map(({ groupMemberId }) => groupMemberId)
    .filter((groupMemberId) => groupMemberId !== me);
  return {
    others,
    text:
      others.length === 0
        ? t("itemised.guess.nobodyYet")
        : t("itemised.guess.lockedIn", {
            names: others.map((id) => firstName(person(id).name)).join(", "),
            count: others.length,
          }),
  };
}

export const closestText = (
  closest: number | undefined,
  me: number,
  person: PersonLookup,
  t: Translate,
) =>
  closest === undefined
    ? null
    : closest === me
      ? t("itemised.reveal.youClosest")
      : t("itemised.reveal.closest", { name: firstName(person(closest).name) });

export const guessPosition = (
  slides: ItemisedSlide[],
  slide: ItemisedSlide,
) => {
  const guesses = slides.filter((each) => guessQuestionOf[each]);
  return { current: guesses.indexOf(slide) + 1, total: guesses.length };
};

export const itemisedOnHome = (itemised: Itemised | null, today: string) =>
  itemised && itemised.year === itemisedYearOn(today)
    ? slidesOf(itemised)
    : null;

export const receiptFileName = (year: number) => `flatsby-${year}.png`;

function closestGuess(guesses: PlacedGuess[], truth: number) {
  let closest: PlacedGuess | undefined;
  for (const guess of guesses)
    if (
      !closest ||
      Math.abs(guess.value - truth) < Math.abs(closest.value - truth)
    )
      closest = guess;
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

export function choreMonths({
  year,
  chores,
}: Pick<Itemised, "year" | "chores">) {
  const busiest = Math.max(1, ...Object.values(chores.days));
  return Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    const length = daysInMonth(month);
    return {
      month,
      days: Array.from({ length: 31 }, (_, day) => {
        if (day >= length) return null;
        const count =
          chores.days[`${month}-${String(day + 1).padStart(2, "0")}`] ?? 0;
        return count === 0 ? 0.08 : 0.3 + (0.7 * count) / busiest;
      }),
    };
  });
}

export const heatShades = ({ heat }: Pick<ItemsYear, "heat">) => {
  const peak = Math.max(1, ...heat.flat());
  return heatSlots.map((_, slot) =>
    heat.map((day) => 0.08 + ((day[slot] ?? 0) / peak) * 0.92),
  );
};

export const CARD_DOTS = { columns: 8, rows: 5 } as const;

export function cardDots({
  categories,
  total,
}: Pick<ItemsYear, "categories" | "total">) {
  const count = CARD_DOTS.columns * CARD_DOTS.rows;
  if (total === 0) return [];
  const shares = categories.map(({ category, total: part }) => ({
    category,
    exact: (part / total) * count,
  }));
  const dots = shares.map(({ category, exact }) => ({
    category,
    count: Math.floor(exact),
    remainder: exact - Math.floor(exact),
  }));
  let missing = count - sum(dots.map((dot) => dot.count));
  for (const dot of [...dots].sort((a, b) => b.remainder - a.remainder)) {
    if (missing === 0) break;
    dot.count += 1;
    missing -= 1;
  }
  return dots.flatMap(({ category, count: n }) =>
    Array.from({ length: n }, () => category),
  );
}

export const itemLegend = (items: ItemsYear, t: Translate) =>
  legendRows(items.categories).map(({ category, total }) => ({
    key: category,
    label:
      category === "rest"
        ? t("itemised.items.rest")
        : t(`shoppingCategories.names.${category}`),
    fill: shoppingFill(category),
    total,
  }));

export const spendingLegend = (
  spending: Pick<Itemised["spending"], "categories">,
  t: Translate,
) =>
  legendRows(spending.categories).map(({ category, total }) => ({
    key: category,
    label:
      category === "rest"
        ? t("itemised.money.rest")
        : t(`expenseCategories.groups.${category}`),
    fill: expenseFill(category),
    total,
  }));

export const shoppingFill = (category: CategoryId | "rest") =>
  categoryFillOnDarkColorMap[
    category === "rest" ? "zinc" : shoppingCategoryColorKeys[category]
  ];

const expenseFill = (category: ExpenseCategoryGroup | "rest") =>
  categoryFillOnDarkColorMap[
    category === "rest" ? "zinc" : expenseCategoryGroupColorKeys[category]
  ];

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

export const bookendWhen = (
  { at, done }: { at: string; done: boolean },
  t: Translate,
  locale: Intl.LocalesArgument,
) => {
  const date = formatCalendarDate(at.slice(0, 10), locale, {
    day: "numeric",
    month: "long",
  });
  return done
    ? `${date}, ${at.slice(11, 16)}`
    : `${date}, ${t("itemised.bookends.open")}`;
};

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
        day: weekdayName(type.weekday, locale, "long"),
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

const percent = (share: number, locale: Intl.LocalesArgument) =>
  new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(share);

export function describeWgTypeBody(
  type: WgType,
  t: Translate,
  locale: Intl.LocalesArgument,
) {
  switch (type.kind) {
    case "crew":
      return t("itemised.type.crewBody", {
        percent: percent(type.share, locale),
        day: weekdayName(type.weekday, locale, "long"),
      });
    case "nightOwls":
      return t("itemised.type.nightOwlsBody", {
        percent: percent(type.share, locale),
      });
    case "lastMinute":
      return t("itemised.type.lastMinuteBody", { minutes: type.minutes });
    case "littleAndOften":
      return t("itemised.type.littleAndOftenBody");
  }
}

export const RECEIPT_SITE = "www.flatsby.com";

const receiptPeriod = (
  { from, to }: Pick<Itemised, "from" | "to">,
  locale: Intl.LocalesArgument,
) => {
  const date = (day: string) =>
    formatCalendarDate(day, locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  return `${date(from)} – ${date(to)}`;
};

export const receiptSubtitle = (
  {
    name,
    groupMembers,
  }: { name: string; groupMembers: { isActive: boolean }[] },
  t: Translate,
) =>
  `${name} · ${t("itemised.receipt.people", {
    count: groupMembers.filter((member) => member.isActive).length,
  })}`;

export const receiptHeading = (
  itemised: Pick<Itemised, "from" | "to">,
  t: Translate,
  locale: Intl.LocalesArgument,
) => `${t("itemised.receipt.title")} ${receiptPeriod(itemised, locale)}`;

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

export const receiptPath = (input: { groupId: number; timeZone: string }) =>
  `/api/itemised/receipt?${new URLSearchParams({
    groupId: String(input.groupId),
    timeZone: input.timeZone,
  })}`;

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
  const wait = longestWait(itemised);
  if (wait)
    lines.push(
      {
        label: t("itemised.receipt.longestWait"),
        value: t("itemised.receipt.days", { count: wait.days }),
      },
      { label: wait.name, value: "", indent: true },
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
