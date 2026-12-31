"use client";

import type { HomeCardName } from "@flatsby/validators/home";
import type { HomeWord } from "@flatsby/validators/home-sentences";
import { Fragment, useState } from "react";
import Link from "next/link";
import { skipToken, useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Skeleton } from "@flatsby/ui/skeleton";
import { deviceTimeZone, listWindow } from "@flatsby/validators/calendar";
import { categoryFillColorMap } from "@flatsby/validators/expenses/category-colors";
import {
  listSentences,
  monthSentence,
  todayWords,
} from "@flatsby/validators/home-sentences";

import { useGroupContext } from "~/app/_components/context/group-context";
import { useTimeOfDay, useToday } from "~/app/_components/local-clock";
import { useCategories } from "~/hooks/use-categories";
import { useIsSaving } from "~/hooks/use-is-saving";
import { useTRPC } from "~/trpc/react";
import { bold, useHomeCardOpened } from "./home-card";
import { PaceLine } from "./pace-line";

const NO_BREAK_SPACE = "\u00a0";

export function HomeSentences({
  groupId,
  children,
}: {
  groupId: number;
  children: (linksStatistics: boolean) => React.ReactNode;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const trpc = useTRPC();
  const today = useToday();
  const time = useTimeOfDay();
  const { currentShoppingList } = useGroupContext();
  const fresh = { staleTime: 0, enabled: !useIsSaving() };
  const group = useQuery(trpc.group.getGroup.queryOptions({ id: groupId }));
  const range = useQuery({
    ...trpc.calendar.range.queryOptions(
      today ? { groupId, ...listWindow(today, today) } : skipToken,
    ),
    ...fresh,
  });
  const lists = useQuery({
    ...trpc.shoppingList.getShoppingLists.queryOptions({ groupId }),
    ...fresh,
  });
  const pace = useQuery({
    ...trpc.stats.getHomePace.queryOptions(
      today ? { groupId, timeZone: deviceTimeZone() } : skipToken,
    ),
    ...fresh,
  });

  const home = group.data?.success ? group.data.data : undefined;
  const alone = home?.groupMembers.length === 1;
  const spent = pace.data?.success ? pace.data.data : undefined;
  const isCalendarEmpty =
    range.data?.success === true && range.data.data.items.length === 0;
  const usesCalendar = !isCalendarEmpty || spent?.hasCalendar;
  const plan =
    today && time && home && range.data?.success && usesCalendar
      ? todayWords(
          range.data.data,
          today,
          time,
          home.thisGroupMember.id,
          t,
          locale,
        )
      : null;
  const openLists = lists.data?.success ? lists.data.data : [];
  const nothingOpen = openLists.every((list) => list.openItems.length === 0);
  const month =
    home && spent
      ? monthSentence(
          spent.spending,
          spent.today,
          { currency: home.currency, alone },
          t,
          locale,
        )
      : null;

  const queries = [group, range, lists, pace];
  type Query = (typeof queries)[number];
  const isLoaded = (query: Query) => query.data?.success === true;
  const failed = queries.filter((query) => query.isFetched && !isLoaded(query));
  const isLoading = (query: Query) =>
    query.isPending && !query.isFetched && query.failureCount === 0;

  const slots = [
    {
      name: t("navigation.calendar"),
      queries:
        isCalendarEmpty && isLoading(pace)
          ? [group, range, pace]
          : [group, range],
      content: plan && (
        <Sentence
          groupId={groupId}
          href={`/calendar?day=${plan.date}`}
          testId="home-today"
          card="calendar"
        >
          <Words words={plan.words} />
        </Sentence>
      ),
    },
    {
      name: t("navigation.shopping"),
      queries: nothingOpen && isLoading(pace) ? [lists, pace] : [lists],
      content: listSentences(
        openLists,
        home?.thisGroupMember.id,
        currentShoppingList?.id,
        t,
      ).map(({ listId, opensOverview, words }) => {
        const href = `/shopping-list/${listId}${opensOverview ? "?lists" : ""}`;
        return (
          <Sentence
            key={href}
            groupId={groupId}
            href={href}
            testId={opensOverview ? "home-more-lists" : "home-missing"}
            card="shopping"
          >
            <Words words={words} />
          </Sentence>
        );
      }),
    },
    {
      name: t("navigation.expenses"),
      queries: [group, pace],
      content: spent && month && (
        <Sentence
          groupId={groupId}
          href={`/home/statistics?range=${month.range}&first=household`}
          testId="home-month"
          card="statistics"
        >
          {t.rich(month.key, {
            ...month.values,
            b: bold,
            line: () =>
              month.isCompared && (
                <PaceLine pace={spent.spending} today={spent.today} />
              ),
          })}
        </Sentence>
      ),
    },
  ];
  const waiting = slots.findIndex((slot) => slot.queries.some(isLoading));
  const ready = waiting === -1 ? slots : slots.slice(0, waiting);
  const [fadeIn] = useState(waiting !== -1);
  const twoLines = (
    <div className="flex flex-col gap-3 px-1">
      <Skeleton className="h-7 w-4/5" />
      <Skeleton className="h-7 w-3/5" />
    </div>
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        fadeIn && "*:animate-in *:fade-in *:duration-300",
      )}
    >
      {today && queries.every(isLoaded) && nothingOpen && spent?.isNew ? (
        <FirstDay groupId={groupId} today={today} alone={alone} />
      ) : (
        ready.map((slot) => (
          <Fragment key={slot.name}>
            {slot.queries.every(isLoaded) ? (
              slot.content
            ) : slot.queries.every((query) => query.isFetched) ? (
              <p className={SENTENCE}>
                {t("home.sentence.failed", { what: slot.name })}
              </p>
            ) : (
              twoLines
            )}
          </Fragment>
        ))
      )}
      {failed.length > 0 && (
        <button
          type="button"
          disabled={failed.some((query) => query.isFetching)}
          onClick={() => {
            for (const query of failed) void query.refetch();
          }}
          className="self-start px-1 font-medium underline decoration-1 underline-offset-4 disabled:opacity-50"
        >
          {t("home.retry")}
        </button>
      )}
      {waiting === -1 ? (
        <div className="flex flex-col gap-6">
          {children(!month && !spent?.isNew)}
        </div>
      ) : (
        twoLines
      )}
    </div>
  );
}

const SENTENCE =
  "text-muted-foreground block rounded-lg px-1 text-2xl leading-9 font-medium tracking-tight wrap-anywhere sm:text-3xl sm:leading-11";

function FirstDay({
  groupId,
  today,
  alone,
}: {
  groupId: number;
  today: string;
  alone: boolean;
}) {
  const t = useTranslations();
  const opened = useHomeCardOpened(groupId);
  const linkTo = (href: string, card: HomeCardName) => {
    return (chunks: React.ReactNode) => (
      <Link
        href={href}
        onClick={() => opened(card)}
        className="decoration-muted-foreground/60 hover:decoration-foreground rounded-lg underline decoration-1 underline-offset-6 transition-colors"
      >
        {bold(chunks)}
      </Link>
    );
  };

  return (
    <p data-testid="home-first-day" className={SENTENCE}>
      {t.rich("home.sentence.firstDay", {
        who: alone ? "alone" : "household",
        list: linkTo("/shopping-list", "shopping"),
        calendar: linkTo(`/calendar?day=${today}`, "calendar"),
        expenses: linkTo("/expenses", "expenses"),
      })}
    </p>
  );
}

function Sentence({
  groupId,
  href,
  testId,
  card,
  children,
}: {
  groupId: number;
  href: string;
  testId: string;
  card: HomeCardName;
  children: React.ReactNode;
}) {
  const opened = useHomeCardOpened(groupId);

  return (
    <Link
      href={href}
      data-testid={testId}
      onClick={() => opened(card)}
      className={cn("group", SENTENCE)}
    >
      {children}
      <span className="whitespace-nowrap">
        {NO_BREAK_SPACE}
        <ChevronRight className="group-hover:text-foreground inline size-5 align-baseline transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function Words({ words }: { words: HomeWord[] }) {
  const { get } = useCategories("shopping");

  return words.map(({ text, isNews, color, categoryId }, index) => {
    const category = categoryId === undefined ? undefined : get(categoryId);
    return (
      <span key={`${index}-${text}`}>
        {(color ?? category) && (
          <span className="whitespace-nowrap">
            {color && (
              <span
                className={cn(
                  "inline-block size-2.5 rounded-full align-middle",
                  categoryFillColorMap[color],
                )}
              />
            )}
            {category && (
              <category.Icon
                className={cn(
                  "inline size-5 align-baseline",
                  category.classes.text,
                )}
              />
            )}
            {NO_BREAK_SPACE}
          </span>
        )}
        {isNews ? bold(text) : text}
      </span>
    );
  });
}
