import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { formatCalendarDate } from "@flatsby/validators/calendar";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import { choreMonths } from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import { cn } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { Huge, Kicker, LegendRow, Mid } from "./StoryText";

export function ChoresSlide({
  itemised,
  people,
}: {
  itemised: Itemised;
  people: StoryPeople;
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
      <Animated.View
        entering={FadeIn.delay(200).duration(600)}
        className="my-5 gap-0.5"
      >
        {choreMonths(itemised).map(({ month, days }) => (
          <View key={month} className="flex-row items-center gap-0.5">
            <Text className="text-muted-foreground w-3 text-xs font-semibold">
              {formatCalendarDate(`${month}-01`, locale, { month: "narrow" })}
            </Text>
            {days
              .map((opacity, day) => ({ day, opacity }))
              .map(({ day, opacity }) => (
                <View
                  key={day}
                  className={cn(
                    "aspect-square flex-1 rounded-xs",
                    categoryFillOnDarkColorMap.green,
                  )}
                  style={{ opacity: opacity ?? 0 }}
                />
              ))}
          </View>
        ))}
      </Animated.View>
      <View className="gap-2.5">
        {titles.map(({ title, total: count }) => (
          <LegendRow
            key={title}
            label={title}
            value={t("itemised.times", { count })}
          />
        ))}
      </View>
      <GuessLine itemised={itemised} question="chores" people={people} />
    </View>
  );
}
