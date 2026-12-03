import type { Itemised } from "@flatsby/validators/itemised";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { weekdayName, weekdays } from "@flatsby/validators/calendar";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import {
  bookendsMatch,
  bookendWhen,
  describeWgType,
  describeWgTypeBody,
  fastestRescue,
  heatShades,
  heatSlots,
  itemLegend,
  longestWait,
  MOTION,
  shoppingFill,
  waffleDots,
  WAIT_BAR_SHARES,
  wgTypeOf,
} from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { after, CountUp, Grow, Pop, pulse, Rise } from "./motion";
import { Big, Divider, Huge, Kicker, LegendRow, Mid, Sub } from "./StoryText";

const DOT_PITCH = 7;
const WAFFLE_ROW_MS = 320;
const HEAT_COLUMN_MS = 50;
const HEAT_FADE_MS = 400;
const PEAK_SCALE = 1.15;
const PEAK_MS = 500;
const LONGEST_BAR_MS = 1600;
const FASTEST_BAR_MS = 250;

const countReaches = (share: number) =>
  MOTION.countUp * (1 - (1 - share) ** (1 / 5));

function Waffle({ itemised, delay }: { itemised: Itemised; delay: number }) {
  const [width, setWidth] = useState(0);
  const { categories, total } = itemised.items;
  const dots = waffleDots(categories, total);
  const columns = Math.max(1, Math.floor(width / DOT_PITCH));
  const rows = Array.from(
    { length: width > 0 ? Math.ceil(dots.length / columns) : 0 },
    (_, row) => dots.slice(row * columns, (row + 1) * columns),
  );

  return (
    <View
      className="my-4 gap-0.5"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {rows.map((row, index) => (
        <Pop
          key={row[0]?.key ?? index}
          delay={delay + countReaches(index / rows.length)}
          duration={WAFFLE_ROW_MS}
          className="flex-row gap-0.5"
        >
          {row.map(({ key, category }) => (
            <View
              key={key}
              className={cn("size-1.5 rounded-xs", shoppingFill(category))}
            />
          ))}
        </Pop>
      ))}
    </View>
  );
}

export function ItemsSlide({
  itemised,
  people,
}: {
  itemised: Itemised;
  people: StoryPeople;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { total } = itemised.items;

  return (
    <View>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.items.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-2.5">
        <CountUp target={total} delay={after(1)}>
          {(value) => <Huge>{value.toLocaleString(locale)}</Huge>}
        </CountUp>
      </Rise>
      <Rise delay={after(2)} className="mt-1.5">
        <Mid>{t("itemised.items.body", { count: total })}</Mid>
      </Rise>
      <Waffle itemised={itemised} delay={after(1)} />
      <View className="gap-2.5">
        {itemLegend(itemised.items, t).map(
          ({ key, label, fill, total: count }, index) => (
            <Rise key={key} delay={after(4 + index)}>
              <LegendRow
                fill={fill}
                label={label}
                value={count.toLocaleString(locale)}
              />
            </Rise>
          ),
        )}
      </View>
      <GuessLine itemised={itemised} question="items" people={people} />
    </View>
  );
}

export function AnthemSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const { top } = itemised.items;
  const [first] = top;
  if (!first) return null;

  return (
    <View>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.anthem.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-3.5">
        <Big>{first.name}</Big>
      </Rise>
      <Rise delay={after(2)} className="mt-2.5">
        <Sub>{t("itemised.anthem.body", { count: first.total })}</Sub>
      </Rise>
      <Rise delay={after(3)}>
        <Divider />
        <Kicker>{t("itemised.anthem.top")}</Kicker>
      </Rise>
      <View className="mt-3 gap-2">
        {top.map(({ name, total }, index) => (
          <Rise key={name} delay={after(4 + index)} className="gap-1.5">
            <View className="flex-row items-center gap-2.5">
              <Text className="text-muted-foreground w-6 text-2xl font-extrabold tracking-tight">
                {index + 1}
              </Text>
              <Text
                numberOfLines={1}
                className="text-foreground flex-1 text-base font-semibold"
              >
                {name}
              </Text>
              <Text className="text-muted-foreground text-sm">
                {t("itemised.times", { count: total })}
              </Text>
            </View>
            <View className="ml-8">
              <Grow
                delay={after(4 + index)}
                className="bg-foreground h-1 rounded-sm"
                style={{ width: `${(total / first.total) * 100}%` }}
              />
            </View>
          </Rise>
        ))}
      </View>
    </View>
  );
}

function PeakCell({ opacity, delay }: { opacity: number; delay: number }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!reduced) scale.set(pulse(PEAK_SCALE, PEAK_MS, delay));
  }, [delay, reduced, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View
      className="bg-foreground h-6 rounded-md"
      style={[{ opacity }, style]}
    />
  );
}

export function TypeSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const locale = useLocale();
  const type = wgTypeOf(itemised.items);
  const shades = heatShades(itemised.items);
  const peak = Math.max(...shades.flat());
  const grid = after(2);
  const settled = grid + (weekdays.length - 1) * HEAT_COLUMN_MS + HEAT_FADE_MS;
  const peakSlot = shades.findIndex((row) => row.includes(peak));
  const peakDay = shades[peakSlot]?.indexOf(peak) ?? -1;

  return (
    <View>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.type.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-3.5">
        <Big>{describeWgType(type, t, locale)}</Big>
      </Rise>
      <View className="my-5 flex-row gap-1">
        <Rise delay={grid} duration={HEAT_FADE_MS} from={0} className="gap-1">
          <View className="h-4" />
          {heatSlots.map((slot) => (
            <View key={slot} className="h-6 w-10 justify-center">
              <Text className="text-muted-foreground text-xs">
                {t(`itemised.type.slotLabels.${slot}`)}
              </Text>
            </View>
          ))}
        </Rise>
        {weekdays.map((day, dayIndex) => (
          <Rise
            key={day}
            delay={grid + dayIndex * HEAT_COLUMN_MS}
            duration={HEAT_FADE_MS}
            from={0}
            className="flex-1 gap-1"
          >
            <Text className="text-muted-foreground h-4 text-center text-xs">
              {weekdayName(day, locale, "short")}
            </Text>
            {heatSlots.map((slot, slotIndex) =>
              slotIndex === peakSlot && dayIndex === peakDay ? (
                <PeakCell key={slot} opacity={peak} delay={settled} />
              ) : (
                <View
                  key={slot}
                  className="bg-foreground h-6 rounded-md"
                  style={{ opacity: shades[slotIndex]?.[dayIndex] ?? 0 }}
                />
              ),
            )}
          </Rise>
        ))}
      </View>
      <Rise delay={after(3)}>
        <Sub>{describeWgTypeBody(type, t, locale)}</Sub>
      </Rise>
    </View>
  );
}

export function WaitSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const longest = longestWait(itemised);
  const fastest = fastestRescue(itemised);
  const fastestAt = after(longest ? 1 : 0);

  return (
    <View className="flex-1">
      {longest && (
        <>
          <Rise delay={after(0)} className="gap-1.5">
            <View className="bg-muted mb-2 size-10 items-center justify-center rounded-xl">
              <Icon name="hourglass" size={20} color="foreground" />
            </View>
            <Kicker>{t("itemised.wait.longest")}</Kicker>
            <Big>{longest.name}</Big>
            <CountUp target={longest.days} delay={after(0)}>
              {(days) => (
                <Sub>{t("itemised.wait.longestBody", { count: days })}</Sub>
              )}
            </CountUp>
            <WaitBar
              share={WAIT_BAR_SHARES.longest}
              fill={categoryFillOnDarkColorMap.orange}
              delay={after(0)}
              duration={LONGEST_BAR_MS}
            />
          </Rise>
          <View className="flex-1" />
        </>
      )}
      {fastest && (
        <>
          <Rise delay={fastestAt} className="gap-1.5">
            <View className="bg-muted mb-2 size-10 items-center justify-center rounded-xl">
              <Icon name="timer" size={20} color="foreground" />
            </View>
            <Kicker>{t("itemised.wait.fastest")}</Kicker>
            <Big>{fastest.name}</Big>
            <Sub>
              {t("itemised.wait.fastestBody", {
                added: fastest.added,
                done: fastest.done,
              })}
            </Sub>
            <WaitBar
              share={WAIT_BAR_SHARES.fastest}
              fill={categoryFillOnDarkColorMap.purple}
              delay={fastestAt + MOTION.enter / 2}
              duration={FASTEST_BAR_MS}
            />
          </Rise>
          <View className="flex-1" />
        </>
      )}
    </View>
  );
}

function WaitBar({
  share,
  fill,
  delay,
  duration,
}: {
  share: number;
  fill: string;
  delay: number;
  duration: number;
}) {
  return (
    <View className="bg-muted mt-2.5 h-1.5 overflow-hidden rounded-sm">
      <Grow
        delay={delay}
        duration={duration}
        className={cn("h-full", fill)}
        style={{ width: `${share * 100}%` }}
      />
    </View>
  );
}

function Bookend({
  delay,
  kicker,
  item,
}: {
  delay: number;
  kicker: string;
  item: { name: string; at: string; done: boolean };
}) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <Rise delay={delay} className="bg-muted/60 rounded-3xl p-4">
      <Kicker>{kicker}</Kicker>
      <View className="mt-2.5 flex-row items-center gap-3">
        {item.done ? (
          <Pop
            delay={delay + MOTION.enter / 2}
            from={0.5}
            className={cn(
              "size-6 items-center justify-center rounded-full",
              categoryFillOnDarkColorMap.green,
            )}
          >
            <Icon name="check" size={14} color="background" />
          </Pop>
        ) : (
          <View className="border-muted-foreground size-6 rounded-full border-2" />
        )}
        <View className="flex-1">
          <Mid>{item.name}</Mid>
        </View>
      </View>
      <Text className="text-muted-foreground mt-1.5 text-sm">
        {bookendWhen(item, t, locale)}
      </Text>
    </Rise>
  );
}

export function BookendsSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const { first, latest } = itemised.items;
  if (!first || !latest) return null;

  return (
    <View className="flex-1">
      <View className="gap-3.5">
        <Bookend
          delay={after(0)}
          kicker={t("itemised.bookends.first", { year: itemised.year })}
          item={first}
        />
        <Bookend
          delay={after(1)}
          kicker={t("itemised.bookends.latest")}
          item={latest}
        />
      </View>
      <View className="flex-1" />
      {bookendsMatch(itemised.items) && (
        <>
          <Rise delay={after(1) + MOTION.enter}>
            <Big>{t("itemised.bookends.punchline")}</Big>
          </Rise>
          <View className="flex-1" />
        </>
      )}
    </View>
  );
}
