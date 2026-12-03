import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { formatCalendarDate } from "@flatsby/validators/calendar";
import { choreMonths } from "@flatsby/validators/itemised";

import type { CalendarPeople } from "~/components/calendar/CalendarPeople";
import { GuessLine } from "./GuessLine";
import { Huge, Kicker, LegendRow, Mid } from "./StoryText";

const DAY_COLUMNS = 31;
const TOP_TITLES = 4;

const doneOpacity = (count: number) =>
  count === 0 ? 0.08 : count === 1 ? 0.55 : 0.9;

export function ChoresSlide({
  itemised,
  people,
}: {
  itemised: Itemised;
  people: CalendarPeople;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { total, titles } = itemised.chores;

  return (
    <View>
      <Kicker>{t("itemised.chores.kicker")}</Kicker>
      <View className="mt-2.5">
        <Huge>{total.toLocaleString(locale)}</Huge>
      </View>
      <View className="mt-1.5">
        <Mid>{t("itemised.chores.body", { count: total })}</Mid>
      </View>
      <GuessLine itemised={itemised} question="chores" people={people} />
      <Animated.View
        entering={FadeIn.delay(200).duration(600)}
        className="my-5 gap-0.5"
      >
        {choreMonths(itemised).map((days, month) => {
          const monthKey = `${itemised.year}-${String(month + 1).padStart(2, "0")}`;
          return (
            <View key={monthKey} className="flex-row items-center gap-0.5">
              <Text className="text-muted-foreground w-3 text-xs font-semibold">
                {formatCalendarDate(`${monthKey}-01`, locale, {
                  month: "narrow",
                })}
              </Text>
              {Array.from({ length: DAY_COLUMNS }, (_, day) => ({
                day,
                opacity: day < days.length ? doneOpacity(days[day] ?? 0) : 0,
              })).map(({ day, opacity }) => (
                <View
                  key={day}
                  className="bg-foreground aspect-square flex-1 rounded-xs"
                  style={{ opacity }}
                />
              ))}
            </View>
          );
        })}
      </Animated.View>
      <View className="gap-2.5">
        {titles.slice(0, TOP_TITLES).map(({ title, total: count }) => (
          <LegendRow
            key={title}
            label={title}
            value={t("itemised.times", { count })}
          />
        ))}
      </View>
    </View>
  );
}
