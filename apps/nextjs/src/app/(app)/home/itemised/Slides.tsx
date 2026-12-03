"use client";

import type { Itemised, WgType } from "@flatsby/validators/itemised";
import type { LucideIcon } from "lucide-react";
import { Check, Hourglass, Lock, Timer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { getCategoryData } from "@flatsby/ui/categories/categories";
import { formatCalendarDate, weekdays } from "@flatsby/validators/calendar";
import { expenseCategoryGroupColorKeys } from "@flatsby/validators/expenses/categories";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import {
  bookendsMatch,
  choreMonths,
  describeWgType,
  formatWholeCurrency,
  hasLongestWait,
  heatSlots,
  longestWaitDays,
  weekdayName,
  wgTypeOf,
  withRest,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { PeekingCat } from "~/app/_components/peeking-cat";
import { GuessResult } from "./Guess";
import {
  Huge,
  Kicker,
  LegendRow,
  Spacer,
  StoryButton,
  Title,
} from "./StoryParts";

const LEGEND_ROWS = 3;
const MAX_DOTS = 1200;
const REST_DOT = "bg-zinc-500";

interface SlideProps {
  story: Story;
  itemised: Itemised;
}

export function CoverSlide({
  story,
  itemised,
  onStart,
}: SlideProps & { onStart: () => void }) {
  const t = useTranslations();
  return (
    <>
      <Kicker>{story.groupName}</Kicker>
      <h1 className="mt-5 text-6xl leading-none font-extrabold tracking-tighter">
        {t("itemised.title", { year: String(itemised.year) })}
      </h1>
      <p className="mt-5 max-w-64 text-sm text-zinc-400">
        {t("itemised.coverBody")}
      </p>
      <Spacer />
      <StoryButton className="relative z-10 mb-32" onClick={onStart}>
        {t("itemised.start")}
      </StoryButton>
      <PeekingCat className="pointer-events-auto absolute -bottom-7 left-1/2 h-32 w-60 -translate-x-1/2 text-zinc-50" />
    </>
  );
}

export function ItemsSlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { items } = itemised;
  const { shown, rest } = withRest(items.categories, LEGEND_ROWS);
  const groups = [
    ...shown.map(({ category, total }) => {
      const data = getCategoryData(category);
      return {
        key: category,
        total,
        name: t(data.name),
        dot: cn("bg-current", data.colorClasses.base),
      };
    }),
    ...(rest > 0
      ? [
          {
            key: "rest",
            total: rest,
            name: t("itemised.items.rest"),
            dot: REST_DOT,
          },
        ]
      : []),
  ];
  const perDot = Math.ceil(items.total / MAX_DOTS);
  const dots = groups.flatMap(({ key, total, dot }) =>
    Array.from({ length: Math.round(total / perDot) }, (_, index) => ({
      id: `${key}-${index}`,
      dot,
    })),
  );

  return (
    <>
      <Kicker>{t("itemised.items.kicker")}</Kicker>
      <Huge className="mt-2">{items.total.toLocaleString(locale)}</Huge>
      <p className="mt-1 text-2xl font-bold tracking-tight">
        {t("itemised.items.body", { count: items.total })}
      </p>
      <div className="mt-5 flex flex-wrap gap-0.5">
        {dots.map(({ id, dot }) => (
          <span key={id} className={cn("size-1 rounded-xs", dot)} />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {groups.map(({ key, total, name, dot }) => (
          <LegendRow
            key={key}
            dot={dot}
            label={name}
            value={total.toLocaleString(locale)}
          />
        ))}
      </div>
      <Spacer />
      <GuessResult story={story} itemised={itemised} question="items" />
    </>
  );
}

export function AnthemSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const [first] = itemised.items.top;
  if (!first) return null;

  return (
    <>
      <Kicker>{t("itemised.anthem.kicker")}</Kicker>
      <Title className="mt-3">{first.name}</Title>
      <p className="mt-3 text-sm text-zinc-400">
        {t("itemised.anthem.body", { count: first.total })}
      </p>
      <hr className="my-5 border-zinc-800" />
      <Kicker>{t("itemised.anthem.top")}</Kicker>
      <ol className="mt-3 flex flex-col gap-3">
        {itemised.items.top.map(({ name, total }, index) => (
          <li key={name} className="flex items-center gap-3">
            <span className="w-5 text-2xl font-extrabold tracking-tight text-zinc-400">
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{name}</span>
                <span className="text-sm text-zinc-400 tabular-nums">
                  {t("itemised.times", { count: total })}
                </span>
              </div>
              <span
                className="animate-in slide-in-from-left-full h-1 rounded-full bg-zinc-50 duration-700"
                style={{ width: `${(total / first.total) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function useTypeBody(type: WgType) {
  const t = useTranslations();
  const locale = useLocale();
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  switch (type.kind) {
    case "crew":
      return t("itemised.type.crewBody", {
        percent: percent.format(type.share),
        day: weekdayName(type.weekday, locale),
      });
    case "nightOwls":
      return t("itemised.type.nightOwlsBody", {
        percent: percent.format(type.share),
      });
    case "lastMinute":
      return t("itemised.type.lastMinuteBody", { minutes: type.minutes });
    case "littleAndOften":
      return t("itemised.type.littleAndOftenBody");
  }
}

export function TypeSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { heat } = itemised.items;
  const type = wgTypeOf(itemised.items);
  const body = useTypeBody(type);
  const peak = Math.max(1, ...heat.flat());

  return (
    <>
      <Kicker>{t("itemised.type.kicker")}</Kicker>
      <Title className="mt-3">{describeWgType(type, t, locale)}</Title>
      <div className="mt-6 flex flex-col gap-1 text-xs text-zinc-400">
        <div className="flex gap-1">
          <span className="w-10 shrink-0" />
          {weekdays.map((day) => (
            <span key={day} className="flex-1 text-center">
              {weekdayName(day, locale, "short")}
            </span>
          ))}
        </div>
        {heatSlots.map((slot, slotIndex) => (
          <div key={slot} className="flex items-center gap-1">
            <span className="w-10 shrink-0 whitespace-nowrap">
              {t(`itemised.type.slotLabels.${slot}`)}
            </span>
            {weekdays.map((day, dayIndex) => (
              <span
                key={day}
                className="h-7 flex-1 rounded-md bg-zinc-50"
                style={{
                  opacity:
                    0.08 + ((heat[dayIndex]?.[slotIndex] ?? 0) / peak) * 0.92,
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm text-zinc-400">{body}</p>
    </>
  );
}

function WaitBlock({
  icon: Icon,
  kicker,
  name,
  body,
  bar,
}: {
  icon: LucideIcon;
  kicker: string;
  name: string;
  body: string;
  bar: string;
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <span className="mb-2 grid size-10 place-items-center rounded-xl bg-zinc-900">
        <Icon className="size-5" />
      </span>
      <Kicker>{kicker}</Kicker>
      <Title>{name}</Title>
      <p className="text-sm text-zinc-400">{body}</p>
      <span className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-900">
        <span
          className={cn(
            "animate-in slide-in-from-left-full block h-full rounded-full duration-1000",
            bar,
          )}
        />
      </span>
    </section>
  );
}

export function WaitSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const { longestOpen, fastest } = itemised.items;

  return (
    <>
      {longestOpen && hasLongestWait(itemised) && (
        <WaitBlock
          icon={Hourglass}
          kicker={t("itemised.wait.longest")}
          name={longestOpen.name}
          body={t("itemised.wait.longestBody", {
            count: longestWaitDays(itemised),
          })}
          bar={cn("w-full", categoryFillOnDarkColorMap.orange)}
        />
      )}
      <Spacer />
      {fastest && (
        <WaitBlock
          icon={Timer}
          kicker={t("itemised.wait.fastest")}
          name={fastest.name}
          body={t("itemised.wait.fastestBody", {
            added: fastest.added,
            done: fastest.done,
          })}
          bar={cn("w-2", categoryFillOnDarkColorMap.purple)}
        />
      )}
      <Spacer />
    </>
  );
}

export function MoneySlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { spending, currency } = itemised;
  const money = (cents: number) => formatWholeCurrency(cents, currency, locale);
  const { shown, rest } = withRest(spending.categories, LEGEND_ROWS);
  const segments = [
    ...shown.map(({ category, total }) => ({
      key: category,
      total,
      name: t(`expenseCategories.groups.${category}`),
      fill: categoryFillOnDarkColorMap[expenseCategoryGroupColorKeys[category]],
    })),
    ...(rest > 0
      ? [
          {
            key: "rest",
            total: rest,
            name: t("itemised.money.rest"),
            fill: REST_DOT,
          },
        ]
      : []),
  ];

  return (
    <>
      <Kicker>{t("itemised.money.kicker")}</Kicker>
      <Huge className="mt-2">{money(spending.total)}</Huge>
      <div className="mt-5 flex h-3.5 gap-0.5 overflow-hidden rounded-full">
        {segments.map(({ key, total, fill }) => (
          <span
            key={key}
            className={cn("animate-in fade-in duration-700", fill)}
            style={{ flexGrow: total, flexBasis: 0 }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {segments.map(({ key, total, name, fill }) => (
          <LegendRow key={key} dot={fill} label={name} value={money(total)} />
        ))}
      </div>
      <GuessResult story={story} itemised={itemised} question="spent" />
      <Spacer />
      <p className="flex items-center gap-1.5 text-xs text-zinc-400">
        <Lock className="size-3" />
        {t("itemised.money.private")}
      </p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <span className="text-sm">{t("itemised.money.yourShare")}</span>
        <span className="text-2xl font-bold tracking-tight tabular-nums">
          {money(spending.yourShare)}
        </span>
      </div>
      {spending.settlements > 0 && (
        <>
          <hr className="my-3 border-zinc-800" />
          <LegendRow
            label={t("itemised.money.settled")}
            value={t("itemised.money.settledBody", {
              count: spending.settlements,
            })}
          />
        </>
      )}
    </>
  );
}

export function ChoresSlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { chores, year } = itemised;
  const months = choreMonths(itemised);
  const peak = Math.max(1, ...months.flat());
  const grid = months.map((days, month) => {
    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
    return {
      monthKey,
      cells: Array.from({ length: 31 }, (_, day) => ({
        id: `${monthKey}-${day + 1}`,
        done: days[day],
      })),
    };
  });

  return (
    <>
      <Kicker>{t("itemised.chores.kicker")}</Kicker>
      <Huge className="mt-2">{chores.total.toLocaleString(locale)}</Huge>
      <p className="mt-1 text-2xl font-bold tracking-tight">
        {t("itemised.chores.body", { count: chores.total })}
      </p>
      <div className="mt-5 flex flex-col gap-0.5">
        {grid.map(({ monthKey, cells }) => (
          <div key={monthKey} className="flex items-center gap-0.5">
            <span className="w-3 shrink-0 text-xs leading-2.5 font-semibold text-zinc-400">
              {formatCalendarDate(`${monthKey}-01`, locale, {
                month: "narrow",
              })}
            </span>
            {cells.map(({ id, done }) => (
              <span
                key={id}
                className={cn(
                  "h-2.5 flex-1 rounded-xs",
                  done !== undefined && categoryFillOnDarkColorMap.green,
                )}
                style={{
                  opacity:
                    done === undefined
                      ? 0
                      : done === 0
                        ? 0.08
                        : 0.3 + (done / peak) * 0.7,
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        {chores.titles.map(({ title, total }) => (
          <LegendRow
            key={title}
            label={title}
            value={t("itemised.times", { count: total })}
          />
        ))}
      </div>
      <Spacer />
      <GuessResult story={story} itemised={itemised} question="chores" />
    </>
  );
}

function Bookend({
  kicker,
  item,
}: {
  kicker: string;
  item: { name: string; at: string; done: boolean };
}) {
  const t = useTranslations();
  const locale = useLocale();
  const when = [
    formatCalendarDate(item.at.slice(0, 10), locale, {
      day: "numeric",
      month: "long",
    }),
    item.at.slice(11),
    ...(item.done ? [] : [t("itemised.bookends.open")]),
  ].join(", ");

  return (
    <section className="rounded-3xl bg-zinc-900 p-5">
      <Kicker>{kicker}</Kicker>
      <div className="mt-2.5 flex items-center gap-3">
        {item.done ? (
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full",
              categoryFillOnDarkColorMap.green,
            )}
          >
            <Check className="size-3.5 text-zinc-950" strokeWidth={3} />
          </span>
        ) : (
          <span className="size-6 shrink-0 rounded-full border-2 border-zinc-400" />
        )}
        <span className="min-w-0 truncate text-2xl font-bold tracking-tight">
          {item.name}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-zinc-400">{when}</p>
    </section>
  );
}

export function BookendsSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const { first, latest } = itemised.items;
  if (!first || !latest) return null;

  return (
    <>
      <Bookend
        kicker={t("itemised.bookends.first", {
          year: String(itemised.year),
        })}
        item={first}
      />
      <div className="h-3.5" />
      <Bookend kicker={t("itemised.bookends.latest")} item={latest} />
      <Spacer />
      {bookendsMatch(itemised.items) && (
        <Title className="text-5xl">{t("itemised.bookends.punchline")}</Title>
      )}
      <Spacer />
    </>
  );
}
