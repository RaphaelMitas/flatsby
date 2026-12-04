"use client";

import type { Itemised } from "@flatsby/validators/itemised";
import type { LucideIcon } from "lucide-react";
import { Check, Hourglass, Lock, Timer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import FlatsbyCat from "@flatsby/ui/custom/icons/FlatsbyCat";
import {
  formatCalendarDate,
  weekdayName,
  weekdays,
} from "@flatsby/validators/calendar";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import { formatWholeCurrency } from "@flatsby/validators/expenses/formatting";
import {
  bookendsMatch,
  bookendWhen,
  choreMonths,
  describeWgType,
  describeWgTypeBody,
  fastestRescue,
  heatShades,
  heatSlots,
  itemLegend,
  longestWait,
  MOTION,
  shoppingFill,
  spendingLegend,
  waffleDots,
  WAIT_BAR_SHARES,
  wgTypeOf,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { GuessResult } from "./Guess";
import {
  after,
  COUNTED,
  CountUp,
  Grow,
  motion,
  Pop,
  pulse,
  Rise,
  together,
} from "./motion";
import {
  Huge,
  Kicker,
  LegendRow,
  Spacer,
  StoryButton,
  Title,
} from "./StoryParts";

const CAT_RISE_MS = 800;
const WAFFLE_ROW = 40;
const HEAT_COLUMN_MS = 50;
const PEAK_PULSE_MS = 500;
const PEAK_SCALE = 1.15;
const MONTH_ROW_MS = 60;
const LONGEST_BAR_MS = 1600;
const FASTEST_BAR_MS = 250;
const CHECK_FROM = 0.5;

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
  const [head = "", ...tail] = t("itemised.title", {
    year: itemised.year,
  }).split(" ");

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{story.groupName}</Kicker>
      </Rise>
      <h1 className="mt-5 text-6xl leading-none font-extrabold tracking-tighter">
        <span className="block" style={motion("rise", after(1))}>
          {head}
        </span>
        <span className="block" style={motion("rise", after(2))}>
          {tail.join(" ")}
        </span>
      </h1>
      <Rise delay={after(3)}>
        <p className="mt-5 max-w-64 text-sm text-zinc-400">
          {t("itemised.coverBody")}
        </p>
      </Rise>
      <Spacer />
      <Rise delay={after(4)} className="relative z-10 mb-32">
        <StoryButton className="w-full" onClick={onStart}>
          {t("itemised.start")}
        </StoryButton>
      </Rise>
      <div className="absolute -bottom-7 left-1/2 h-32 w-60 -translate-x-1/2 overflow-hidden">
        <div
          className="flex justify-center"
          style={motion("peek", after(3), CAT_RISE_MS)}
        >
          <FlatsbyCat animate={false} className="h-64 text-zinc-50" />
        </div>
      </div>
    </>
  );
}

const rowsOf = <Item,>(items: Item[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, row) => ({
    row,
    items: items.slice(row * size, (row + 1) * size),
  }));

export function ItemsSlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { items } = itemised;
  const rows = rowsOf(waffleDots(items.categories, items.total), WAFFLE_ROW);

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.items.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)}>
        <CountUp target={items.total} delay={after(1)}>
          {(value) => (
            <Huge className="mt-2" fit={items.total.toLocaleString(locale)}>
              {value.toLocaleString(locale)}
            </Huge>
          )}
        </CountUp>
      </Rise>
      <Rise delay={after(2)}>
        <p className="mt-1 text-2xl font-bold tracking-tight">
          {t("itemised.items.body", { count: items.total })}
        </p>
      </Rise>
      <div className="mt-5 flex flex-col gap-0.5">
        {rows.map(({ row, items: dots }) => (
          <div key={row} className="flex gap-0.5">
            {dots.map(({ key, category }) => (
              <span
                key={key}
                className={cn("size-1.5 rounded-xs", shoppingFill(category))}
                style={motion(
                  "pop",
                  after(1) + (row / rows.length) * MOTION.countUp,
                )}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {itemLegend(items, t).map(({ key, label, fill, total }, index) => (
          <Rise key={key} delay={after(4 + index)}>
            <LegendRow
              dot={fill}
              label={label}
              value={total.toLocaleString(locale)}
            />
          </Rise>
        ))}
      </div>
      <GuessResult
        story={story}
        itemised={itemised}
        question="items"
        delay={COUNTED}
      />
    </>
  );
}

export function AnthemSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const [first] = itemised.items.top;
  if (!first) return null;

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.anthem.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)}>
        <Title className="mt-3">{first.name}</Title>
      </Rise>
      <Rise delay={after(2)}>
        <p className="mt-3 text-sm text-zinc-400">
          {t("itemised.anthem.body", { count: first.total })}
        </p>
      </Rise>
      <Rise delay={after(3)}>
        <hr className="my-5 border-zinc-800" />
        <Kicker>{t("itemised.anthem.top")}</Kicker>
      </Rise>
      <ol className="mt-3 flex flex-col gap-3">
        {itemised.items.top.map(({ name, total }, index) => (
          <li key={name} style={motion("rise", after(4 + index))}>
            <div className="flex items-center gap-3">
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
                <Grow
                  delay={after(4 + index)}
                  className="h-1 rounded-full bg-zinc-50"
                  style={{ width: `${(total / first.total) * 100}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

const peakOf = (shades: number[][]) => {
  let peak = { slot: 0, day: 0, shade: -1 };
  for (const [slot, days] of shades.entries())
    for (const [day, shade] of days.entries())
      if (shade > peak.shade) peak = { slot, day, shade };
  return peak;
};

export function TypeSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const type = wgTypeOf(itemised.items);
  const shades = heatShades(itemised.items);
  const peak = peakOf(shades);
  const cellsIn = (day: number) => after(2) + day * HEAT_COLUMN_MS;
  const emphasis = cellsIn(weekdays.length - 1) + MOTION.enter;

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.type.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)}>
        <Title className="mt-3">{describeWgType(type, t, locale)}</Title>
      </Rise>
      <div className="mt-6 flex flex-col gap-1 text-xs text-zinc-400">
        <Rise delay={after(2)} className="flex gap-1">
          <span className="w-10 shrink-0" />
          {weekdays.map((day) => (
            <span key={day} className="flex-1 text-center">
              {weekdayName(day, locale, "short")}
            </span>
          ))}
        </Rise>
        {heatSlots.map((slot, slotIndex) => (
          <div key={slot} className="flex items-center gap-1">
            <span
              className="w-10 shrink-0 whitespace-nowrap"
              style={motion("fade", after(2))}
            >
              {t(`itemised.type.slotLabels.${slot}`)}
            </span>
            {weekdays.map((day, dayIndex) => {
              const isPeak = peak.slot === slotIndex && peak.day === dayIndex;
              return (
                <span
                  key={day}
                  className="h-7 flex-1 rounded-md bg-zinc-50"
                  style={{
                    opacity: shades[slotIndex]?.[dayIndex] ?? 0,
                    ...(isPeak
                      ? together(
                          motion("fade", cellsIn(dayIndex)),
                          pulse(PEAK_SCALE, emphasis, PEAK_PULSE_MS),
                        )
                      : motion("fade", cellsIn(dayIndex))),
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <Rise delay={after(3)}>
        <p className="mt-5 text-sm text-zinc-400">
          {describeWgTypeBody(type, t, locale)}
        </p>
      </Rise>
    </>
  );
}

function WaitBlock({
  order,
  icon: Icon,
  kicker,
  name,
  body,
  fill,
  share,
  grow,
}: {
  order: number;
  icon: LucideIcon;
  kicker: string;
  name: string;
  body: string;
  fill: string;
  share: number;
  grow: number;
}) {
  return (
    <Rise delay={after(order)} className="flex flex-col gap-1.5">
      <span className="mb-2 grid size-10 place-items-center rounded-xl bg-zinc-900">
        <Icon className="size-5" />
      </span>
      <Kicker>{kicker}</Kicker>
      <Title>{name}</Title>
      <p className="text-sm text-zinc-400">{body}</p>
      <span className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-900">
        <Grow
          delay={after(order)}
          duration={grow}
          className={cn("h-full rounded-full", fill)}
          style={{ width: `${share * 100}%` }}
        />
      </span>
    </Rise>
  );
}

export function WaitSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const longest = longestWait(itemised);
  const fastest = fastestRescue(itemised);

  return (
    <>
      {longest && (
        <CountUp target={longest.days} delay={after(0)}>
          {(days) => (
            <WaitBlock
              order={0}
              icon={Hourglass}
              kicker={t("itemised.wait.longest")}
              name={longest.name}
              body={t("itemised.wait.longestBody", { count: days })}
              fill={categoryFillOnDarkColorMap.orange}
              share={WAIT_BAR_SHARES.longest}
              grow={LONGEST_BAR_MS}
            />
          )}
        </CountUp>
      )}
      <Spacer />
      {fastest && (
        <WaitBlock
          order={1}
          icon={Timer}
          kicker={t("itemised.wait.fastest")}
          name={fastest.name}
          body={t("itemised.wait.fastestBody", {
            added: fastest.added,
            done: fastest.done,
          })}
          fill={categoryFillOnDarkColorMap.purple}
          share={WAIT_BAR_SHARES.fastest}
          grow={FASTEST_BAR_MS}
        />
      )}
      <Spacer />
    </>
  );
}

const withOffsets = <Row extends { total: number }>(rows: Row[]) => {
  const total = rows.reduce((all, row) => all + row.total, 0) || 1;
  let start = 0;
  return rows.map((row) => {
    const share = row.total / total;
    const offset = start;
    start += share;
    return { ...row, share, offset };
  });
};

export function MoneySlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { spending, currency } = itemised;
  const money = (cents: number) => formatWholeCurrency(cents, currency, locale);
  const segments = withOffsets(spendingLegend(spending, t));
  const footer = after(4 + segments.length);

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.money.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)}>
        <CountUp target={spending.total} delay={after(1)}>
          {(value) => (
            <Huge className="mt-2" fit={money(spending.total)}>
              {money(value)}
            </Huge>
          )}
        </CountUp>
      </Rise>
      <div className="mt-5 flex h-3.5 gap-0.5 overflow-hidden rounded-full">
        {segments.map(({ key, total, fill, share, offset }) => (
          <span
            key={key}
            className={cn("origin-left", fill)}
            style={{
              flexGrow: total,
              flexBasis: 0,
              ...motion(
                "grow",
                after(2) + offset * MOTION.grow,
                share * MOTION.grow,
              ),
            }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {segments.map(({ key, total, label, fill }, index) => (
          <Rise key={key} delay={after(3 + index)}>
            <LegendRow dot={fill} label={label} value={money(total)} />
          </Rise>
        ))}
      </div>
      <GuessResult
        story={story}
        itemised={itemised}
        question="spent"
        delay={COUNTED}
      />
      <Spacer />
      <Rise delay={footer}>
        <p className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Lock className="size-3" />
          {t("itemised.money.private")}
        </p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="text-sm">{t("itemised.money.yourShare")}</span>
          <CountUp target={spending.yourShare} delay={footer}>
            {(value) => (
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {money(value)}
              </span>
            )}
          </CountUp>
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
      </Rise>
    </>
  );
}

export function ChoresSlide({ story, itemised }: SlideProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { chores } = itemised;
  const grid = choreMonths(itemised).map(({ month, days }) => ({
    month,
    cells: days.map((opacity, day) => ({ id: `${month}-${day + 1}`, opacity })),
  }));

  return (
    <>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.chores.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)}>
        <CountUp target={chores.total} delay={after(1)}>
          {(value) => (
            <Huge className="mt-2" fit={chores.total.toLocaleString(locale)}>
              {value.toLocaleString(locale)}
            </Huge>
          )}
        </CountUp>
      </Rise>
      <Rise delay={after(2)}>
        <p className="mt-1 text-2xl font-bold tracking-tight">
          {t("itemised.chores.body", { count: chores.total })}
        </p>
      </Rise>
      <div className="mt-5 flex flex-col gap-0.5">
        {grid.map(({ month, cells }, index) => (
          <div
            key={month}
            className="flex items-center gap-0.5"
            style={motion("fade", after(3) + index * MONTH_ROW_MS)}
          >
            <span className="w-3 shrink-0 text-xs leading-2.5 font-semibold text-zinc-400">
              {formatCalendarDate(`${month}-01`, locale, {
                month: "narrow",
              })}
            </span>
            {cells.map(({ id, opacity }) => (
              <span
                key={id}
                className={cn(
                  "h-2.5 flex-1 rounded-xs",
                  opacity !== null && categoryFillOnDarkColorMap.green,
                )}
                style={{ opacity: opacity ?? 0 }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        {chores.titles.map(({ title, total }, index) => (
          <Rise key={title} delay={after(4 + index)}>
            <LegendRow
              label={title}
              value={t("itemised.times", { count: total })}
            />
          </Rise>
        ))}
      </div>
      <GuessResult
        story={story}
        itemised={itemised}
        question="chores"
        delay={COUNTED}
      />
    </>
  );
}

function Bookend({
  order,
  kicker,
  item,
}: {
  order: number;
  kicker: string;
  item: { name: string; at: string; done: boolean };
}) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <Rise delay={after(order)} className="rounded-3xl bg-zinc-900 p-5">
      <Kicker>{kicker}</Kicker>
      <div className="mt-2.5 flex items-center gap-3">
        {item.done ? (
          <Pop
            delay={after(order + 2)}
            from={CHECK_FROM}
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full",
              categoryFillOnDarkColorMap.green,
            )}
          >
            <Check className="size-3.5 text-zinc-950" strokeWidth={3} />
          </Pop>
        ) : (
          <span className="size-6 shrink-0 rounded-full border-2 border-zinc-400" />
        )}
        <span className="min-w-0 truncate text-2xl font-bold tracking-tight">
          {item.name}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-zinc-400">
        {bookendWhen(item, t, locale)}
      </p>
    </Rise>
  );
}

export function BookendsSlide({ itemised }: SlideProps) {
  const t = useTranslations();
  const { first, latest } = itemised.items;
  if (!first || !latest) return null;

  return (
    <>
      <Bookend
        order={0}
        kicker={t("itemised.bookends.first", { year: itemised.year })}
        item={first}
      />
      <div className="h-3.5" />
      <Bookend order={1} kicker={t("itemised.bookends.latest")} item={latest} />
      <Spacer />
      {bookendsMatch(itemised.items) && (
        <Rise delay={after(4)}>
          <Title className="text-5xl">{t("itemised.bookends.punchline")}</Title>
        </Rise>
      )}
      <Spacer />
    </>
  );
}
