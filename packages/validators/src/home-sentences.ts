import type { Translate } from "@flatsby/i18n/message-key";

import { msg } from "@flatsby/i18n/message-key";

import type { CalendarColor, CalendarEntry, CalendarRange } from "./calendar";
import type { Pace } from "./home";
import type { ShoppingListItem } from "./shopping-list";
import {
  addDays,
  formatCalendarDate,
  homePlan,
  monthOf,
  shiftMonth,
} from "./calendar";
import { formatCurrencyFromCents } from "./expenses/formatting";
import {
  hasPreviousToDate,
  isEmptyPace,
  paceLabels,
  paceSummary,
  reachesWholeMonth,
  sum,
} from "./home";

export interface HomeWord {
  text: string;
  isNews: boolean;
  color?: CalendarColor;
  categoryId?: string;
}

const MAX_NAME_LENGTH = 45;

const glue = (text: string): HomeWord => ({ text, isNews: false });
const news = (text: string): HomeWord => ({ text, isNews: true });

function shortened(title: string) {
  const name = title.replaceAll("-", "\u2011");
  if (name.length <= MAX_NAME_LENGTH) return name;
  const start = name.slice(0, MAX_NAME_LENGTH + 1);
  const space = start.lastIndexOf(" ");
  return `${start.slice(0, space > 0 ? space : MAX_NAME_LENGTH)}…`;
}

const MOST_NAMED = 3;
const COMPARES_FROM_DAY = "04";
const SLOT = "\uFFFC";

const mostOf = <Thing>(things: Thing[]) =>
  things.length === MOST_NAMED + 1 ? things : things.slice(0, MOST_NAMED);

function phrase(
  say: (things: string) => string,
  named: HomeWord[][],
  rest: number,
  t: Translate,
) {
  const parts =
    rest > 0
      ? [...named, [news(t("home.sentence.more", { count: rest }))]]
      : named;
  const words = parts.flatMap((part, index) => {
    if (index === 0) return part;
    const isLast = index === parts.length - 1;
    return [glue(isLast ? ` ${t("home.sentence.and")} ` : ", "), ...part];
  });
  const [lead = "", trail = ""] = say(SLOT).split(SLOT);
  const isClosed = trail === "." && /[.!?…]$/.test(words.at(-1)?.text ?? "");
  return [glue(lead), ...words, glue(isClosed ? "" : trail)];
}

export function todayWords(
  range: CalendarRange,
  today: string,
  now: string,
  meId: number,
  t: Translate,
  locale: Intl.LocalesArgument,
): { date: string; words: HomeWord[] } {
  const { late, next, tomorrow } = homePlan(range, today, now, meId);
  const isYours = ({ occurrence }: CalendarEntry) =>
    occurrence.turnGroupMemberId === meId;
  const isOthers = (entry: CalendarEntry) => !isYours(entry);
  const say =
    (key: "turn" | "day" | "also", when: string, date: string) =>
    (things: string) =>
      t(`home.sentence.${key}`, {
        when,
        weekday: formatCalendarDate(date, locale, { weekday: "long" }),
        things,
      });
  const stillOpen = (key: "turn" | "day", entries: typeof late) => {
    const since = entries.map(
      ({ missed = [], occurrence }) => missed[0] ?? occurrence.date,
    );
    const [first = today] = since;
    const isOneRecentDay =
      first > addDays(today, -7) && since.every((date) => date === first);
    return {
      entries,
      say: say(key, isOneRecentDay ? "since" : "still", first),
    };
  };
  const coming = ({ date, entries }: NonNullable<typeof next>) => {
    const when =
      date === today
        ? "today"
        : date === addDays(today, 1)
          ? "tomorrow"
          : "later";
    const yours = entries.filter(isYours);
    return [
      { entries: yours, say: say("turn", when, date) },
      {
        entries: entries.filter(isOthers),
        say: say(yours.length > 0 ? "also" : "day", when, date),
      },
    ];
  };

  const isToday = next?.date === today;
  const groups = [
    stillOpen("turn", late.filter(isYours)),
    ...(next && isToday ? coming(next) : []),
    stillOpen("day", late.filter(isOthers)),
    ...(next && !isToday ? coming(next) : []),
    { entries: tomorrow, say: say("day", "tomorrow", today) },
  ].filter(({ entries }) => entries.length > 0);

  const things = groups.flatMap(({ entries }) => entries);
  const named = new Set(mostOf(things));
  const rest = things.length - named.size;
  const isOneGroup = groups.length === 1;
  const sentences = groups.flatMap(({ entries, say }) => {
    const words = entries
      .filter((entry) => named.has(entry))
      .map(({ item, occurrence }) => [
        { ...news(shortened(item.title)), color: item.color },
        ...(item.time && occurrence.date >= today
          ? [glue(` ${t("home.sentence.at")}\u00a0`), news(item.time.start)]
          : []),
      ]);
    return words.length > 0
      ? [phrase(say, words, isOneGroup ? rest : 0, t)]
      : [];
  });
  if (rest > 0 && !isOneGroup)
    sentences.push([glue(t("home.sentence.andMore", { count: rest }))]);
  if (groups.length === 0) sentences.push([glue(t("home.sentence.freeWeek"))]);
  else if (late.length === 0 && !isToday)
    sentences.unshift([glue(t("home.sentence.freeDay"))]);
  return {
    date: late.length > 0 || !next ? today : next.date,
    words: sentences.flatMap((words, index) =>
      index === 0 ? words : [glue(" "), ...words],
    ),
  };
}

export type OpenItem = Pick<
  ShoppingListItem,
  "id" | "name" | "categoryId" | "claimedByGroupMemberId"
>;

interface OpenList {
  id: number;
  name: string;
  openItems: OpenItem[];
}

const MOST_LISTS = 2;

export function listSentences(
  allLists: OpenList[],
  meId: number | undefined,
  lastUsedId: number | undefined,
  t: Translate,
): { listId: number; opensOverview?: boolean; words: HomeWord[] }[] {
  const lists = [
    ...allLists.filter(({ id }) => id === lastUsedId),
    ...allLists.filter(({ id }) => id !== lastUsedId),
  ];
  const isMissing = ({ claimedByGroupMemberId: claimer }: OpenItem) =>
    claimer === null || claimer === meId;
  const about = (say: (things: string) => string, items: OpenItem[]) => {
    const named = mostOf(items);
    return phrase(
      say,
      named.map(({ name, categoryId }) => [
        categoryId === "other"
          ? news(shortened(name))
          : { ...news(shortened(name)), categoryId },
      ]),
      items.length - named.length,
      t,
    );
  };

  const missing = lists
    .map(({ openItems, ...list }) => ({
      ...list,
      items: openItems.filter(isMissing),
    }))
    .filter(({ items }) => items.length > 0);
  const [claimed, ...otherClaimed] = lists.filter(
    ({ openItems }) => openItems.length > 0,
  );
  if (missing.length === 0 && otherClaimed.length > 0)
    return lists.slice(0, 1).map(({ id }) => ({
      listId: id,
      opensOverview: true,
      words: [glue(t("home.sentence.allClaimed"))],
    }));
  if (missing.length === 0 && claimed)
    return [
      {
        listId: claimed.id,
        words: about(
          (things) => t("home.sentence.claimed", { things }),
          claimed.openItems,
        ),
      },
    ];
  if (missing.length === 0)
    return lists.slice(0, 1).map(({ id }) => ({
      listId: id,
      words: [glue(t("home.sentence.nothingMissing"))],
    }));
  const unnamed = missing.length - MOST_LISTS;
  return [
    ...missing.slice(0, MOST_LISTS).map(({ id, name, items }) => ({
      listId: id,
      words: about(
        (things) =>
          t(
            lists.length > 1
              ? "home.sentence.missingOn"
              : "home.sentence.missing",
            { count: items.length, list: shortened(name), things },
          ),
        items,
      ),
    })),
    ...(unnamed > 0 ? lists.slice(0, 1) : []).map(({ id }) => ({
      listId: id,
      opensOverview: true,
      words: [glue(t("home.sentence.moreLists", { count: unnamed }))],
    })),
  ];
}

export function monthSentence(
  pace: Pace,
  today: string,
  { currency, alone }: { currency: string; alone: boolean },
  t: Translate,
  locale: Intl.LocalesArgument,
) {
  if (isEmptyPace(pace)) return null;
  const money = (cents: number) =>
    formatCurrencyFromCents({ cents, currency, locale });
  const { total, difference, direction } = paceSummary(pace);
  const labels = paceLabels(today, locale);
  const isCompared =
    hasPreviousToDate(pace) && today.slice(8) >= COMPARES_FROM_DAY;
  const values = {
    month: labels.month,
    previousMonth: labels.previousMonth,
    who: alone ? "alone" : "household",
  };
  if (total === 0)
    return {
      key: msg("home.sentence.nothingSpent"),
      range: shiftMonth(monthOf(today), -1),
      isCompared: false,
      values: { ...values, total: money(sum(pace.previous)) },
    };
  return {
    key: msg("home.sentence.spent"),
    range: monthOf(today),
    isCompared,
    values: {
      ...values,
      total: money(total),
      amount: money(Math.abs(difference)),
      pace: isCompared ? direction : "none",
      when: t(
        reachesWholeMonth(pace)
          ? "home.sentence.wholeMonth"
          : "home.sentence.monthSoFar",
      ),
    },
  };
}
