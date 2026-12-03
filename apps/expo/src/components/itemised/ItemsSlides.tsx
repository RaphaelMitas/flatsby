import type { Translate } from "@flatsby/i18n/message-key";
import type {
  Itemised,
  ItemisedSlide,
  WgType,
} from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { formatCalendarDate, weekdays } from "@flatsby/validators/calendar";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import {
  bookendsMatch,
  describeWgType,
  hasLongestWait,
  heatSlots,
  longestWaitDays,
  weekdayName,
  wgTypeOf,
  withRest,
} from "@flatsby/validators/itemised";

import type { CalendarPeople } from "~/components/calendar/CalendarPeople";
import { getCategoryData } from "~/components/shoppingList/ShoppingListCategory";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn, useThemeColors } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { Big, Divider, Huge, Kicker, LegendRow, Mid, Sub } from "./StoryText";

const MAX_DOTS = 720;
const LEGEND_ROWS = 3;
const ANTHEM_ROWS = 5;

export function ItemsSlide({
  itemised,
  people,
}: {
  itemised: Itemised;
  people: CalendarPeople;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { total, categories } = itemised.items;
  const perDot = Math.max(1, Math.ceil(total / MAX_DOTS));
  const dots = categories.flatMap(({ category, total: count }) => {
    const fill =
      categoryFillOnDarkColorMap[
        getCategoryData({ categoryId: category }).colorKey
      ];
    return Array.from({ length: Math.round(count / perDot) }, (_, index) => ({
      key: `${category}-${index}`,
      fill,
    }));
  });
  const { shown, rest } = withRest(categories, LEGEND_ROWS);

  return (
    <View>
      <Kicker>{t("itemised.items.kicker")}</Kicker>
      <View className="mt-2.5">
        <Huge>{total.toLocaleString(locale)}</Huge>
      </View>
      <View className="mt-1.5">
        <Mid>{t("itemised.items.body", { count: total })}</Mid>
      </View>
      <GuessLine itemised={itemised} question="items" people={people} />
      <Animated.View
        entering={FadeIn.delay(200).duration(600)}
        className="my-4 flex-row flex-wrap gap-0.5"
      >
        {dots.map(({ key, fill }) => (
          <View key={key} className={cn("size-1.5 rounded-xs", fill)} />
        ))}
      </Animated.View>
      <View className="gap-2.5">
        {shown.map(({ category, total: count }) => {
          const { colorKey, name } = getCategoryData({ categoryId: category });
          return (
            <LegendRow
              key={category}
              fill={categoryFillOnDarkColorMap[colorKey]}
              label={t(name)}
              value={count.toLocaleString(locale)}
            />
          );
        })}
        {rest > 0 && (
          <LegendRow
            fill={categoryFillOnDarkColorMap.zinc}
            label={t("itemised.items.rest")}
            value={rest.toLocaleString(locale)}
          />
        )}
      </View>
    </View>
  );
}

export function AnthemSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const top = itemised.items.top.slice(0, ANTHEM_ROWS);
  const [first] = top;
  if (!first) return null;

  return (
    <View>
      <Kicker>{t("itemised.anthem.kicker")}</Kicker>
      <Animated.View entering={FadeInDown.duration(400)} className="mt-3.5">
        <Big>{first.name}</Big>
      </Animated.View>
      <View className="mt-2.5">
        <Sub>{t("itemised.anthem.body", { count: first.total })}</Sub>
      </View>
      <Divider />
      <Kicker>{t("itemised.anthem.top")}</Kicker>
      <View className="mt-3 gap-2">
        {top.map(({ name, total }, index) => (
          <Animated.View
            key={name}
            entering={FadeIn.delay(150 + index * 80).duration(300)}
            className="gap-1.5"
          >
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
              <View
                className="bg-foreground h-1 rounded-sm"
                style={{ width: `${(total / first.total) * 100}%` }}
              />
            </View>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const percentOf = (share: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: "percent" }).format(share);

function typeBody(type: WgType, t: Translate, locale: string) {
  switch (type.kind) {
    case "crew":
      return t("itemised.type.crewBody", {
        percent: percentOf(type.share, locale),
        day: weekdayName(type.weekday, locale),
      });
    case "nightOwls":
      return t("itemised.type.nightOwlsBody", {
        percent: percentOf(type.share, locale),
      });
    case "lastMinute":
      return t("itemised.type.lastMinuteBody", { minutes: type.minutes });
    case "littleAndOften":
      return t("itemised.type.littleAndOftenBody");
  }
}

export function TypeSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const locale = useLocale();
  const type = wgTypeOf(itemised.items);
  const { heat } = itemised.items;
  const peak = Math.max(1, ...heat.flat());

  return (
    <View>
      <Kicker>{t("itemised.type.kicker")}</Kicker>
      <Animated.View entering={FadeInDown.duration(400)} className="mt-3.5">
        <Big>{describeWgType(type, t, locale)}</Big>
      </Animated.View>
      <Animated.View
        entering={FadeIn.delay(200).duration(500)}
        className="my-5 gap-1"
      >
        <View className="flex-row gap-1">
          <View className="w-10" />
          {weekdays.map((day) => (
            <Text
              key={day}
              className="text-muted-foreground flex-1 text-center text-xs"
            >
              {weekdayName(day, locale, "short")}
            </Text>
          ))}
        </View>
        {heatSlots.map((slot, slotIndex) => (
          <View key={slot} className="flex-row items-center gap-1">
            <Text className="text-muted-foreground w-10 text-xs">
              {t(`itemised.type.slotLabels.${slot}`)}
            </Text>
            {weekdays.map((day, dayIndex) => (
              <View
                key={day}
                className="bg-foreground h-6 flex-1 rounded-md"
                style={{
                  opacity:
                    0.08 + ((heat[dayIndex]?.[slotIndex] ?? 0) / peak) * 0.92,
                }}
              />
            ))}
          </View>
        ))}
      </Animated.View>
      <Sub>{typeBody(type, t, locale)}</Sub>
    </View>
  );
}

function WaitBlock({
  icon,
  kicker,
  name,
  body,
  share,
}: {
  icon: "hourglass" | "timer";
  kicker: string;
  name: string;
  body: string;
  share: number;
}) {
  return (
    <Animated.View entering={FadeInDown.duration(400)} className="gap-1.5">
      <View className="bg-muted mb-2 size-10 items-center justify-center rounded-xl">
        <Icon name={icon} size={20} color="foreground" />
      </View>
      <Kicker>{kicker}</Kicker>
      <Big>{name}</Big>
      <Sub>{body}</Sub>
      <View className="bg-muted mt-2.5 h-1.5 overflow-hidden rounded-sm">
        <View
          className="bg-foreground h-full"
          style={{ width: `${share * 100}%` }}
        />
      </View>
    </Animated.View>
  );
}

export function WaitSlide({
  itemised,
  slides,
}: {
  itemised: Itemised;
  slides: ItemisedSlide[];
}) {
  const t = useTranslations();
  const { longestOpen, fastest } = itemised.items;
  const days = longestWaitDays(itemised);

  return (
    <View className="flex-1 justify-around">
      {longestOpen && hasLongestWait(itemised) && (
        <WaitBlock
          icon="hourglass"
          kicker={t("itemised.wait.longest")}
          name={longestOpen.name}
          body={t("itemised.wait.longestBody", { count: days })}
          share={1}
        />
      )}
      {fastest && slides.includes("items") && (
        <WaitBlock
          icon="timer"
          kicker={t("itemised.wait.fastest")}
          name={fastest.name}
          body={t("itemised.wait.fastestBody", {
            added: fastest.added,
            done: fastest.done,
          })}
          share={0.03}
        />
      )}
    </View>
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
  const { getColor } = useThemeColors();
  const day = formatCalendarDate(item.at.slice(0, 10), locale, {
    day: "numeric",
    month: "long",
  });

  return (
    <View className="bg-muted/60 rounded-3xl p-4">
      <Kicker>{kicker}</Kicker>
      <View className="mt-2.5 flex-row items-center gap-3">
        {item.done ? (
          <View
            className="size-6 items-center justify-center rounded-full"
            style={{ backgroundColor: getColor("success") }}
          >
            <Icon name="check" size={14} color="background" />
          </View>
        ) : (
          <View className="border-muted-foreground size-6 rounded-full border-2" />
        )}
        <View className="flex-1">
          <Mid>{item.name}</Mid>
        </View>
      </View>
      <Text className="text-muted-foreground mt-1.5 text-sm">
        {[
          day,
          item.done ? item.at.slice(11) : t("itemised.bookends.open"),
        ].join(", ")}
      </Text>
    </View>
  );
}

export function BookendsSlide({ itemised }: { itemised: Itemised }) {
  const t = useTranslations();
  const { first, latest } = itemised.items;
  if (!first || !latest) return null;

  return (
    <View className="flex-1 justify-around">
      <Animated.View entering={FadeInDown.duration(400)} className="gap-3.5">
        <Bookend
          kicker={t("itemised.bookends.first", { year: itemised.year })}
          item={first}
        />
        <Bookend kicker={t("itemised.bookends.latest")} item={latest} />
      </Animated.View>
      {bookendsMatch(itemised.items) && (
        <Animated.View entering={FadeIn.delay(500).duration(500)}>
          <Big>{t("itemised.bookends.punchline")}</Big>
        </Animated.View>
      )}
    </View>
  );
}
