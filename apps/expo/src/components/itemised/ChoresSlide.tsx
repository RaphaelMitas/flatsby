import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { formatCalendarDate } from "@flatsby/validators/calendar";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import { choreMonths, MOTION } from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import { cn } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { after, CountUp, Rise } from "./motion";
import { Huge, Kicker, LegendRow, Mid } from "./StoryText";

const DAYS = Array.from({ length: 31 }, (_, day) => day);
const MONTH_MS = 60;
const MONTH_FADE_MS = 360;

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
  const months = choreMonths(itemised);
  const grid = after(3);
  const titlesAt = grid + months.length * MONTH_MS;

  return (
    <View>
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.chores.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-2.5">
        <CountUp target={total} delay={after(1)}>
          {(value) => <Huge>{value.toLocaleString(locale)}</Huge>}
        </CountUp>
      </Rise>
      <Rise delay={after(2)} className="mt-1.5">
        <Mid>{t("itemised.chores.body", { count: total })}</Mid>
      </Rise>
      <View className="my-5 gap-0.5">
        {months.map(({ month, days }, index) => (
          <Rise
            key={month}
            delay={grid + index * MONTH_MS}
            duration={MONTH_FADE_MS}
            from={0}
            className="flex-row items-center gap-0.5"
          >
            <Text className="text-muted-foreground w-3 text-xs font-semibold">
              {formatCalendarDate(`${month}-01`, locale, { month: "narrow" })}
            </Text>
            {DAYS.map((day) => (
              <View
                key={day}
                className={cn(
                  "aspect-square flex-1 rounded-xs",
                  categoryFillOnDarkColorMap.green,
                )}
                style={{ opacity: days[day] ?? 0 }}
              />
            ))}
          </Rise>
        ))}
      </View>
      <View className="gap-2.5">
        {titles.map(({ title, total: count }, index) => (
          <Rise key={title} delay={titlesAt + index * MOTION.stagger}>
            <LegendRow label={title} value={t("itemised.times", { count })} />
          </Rise>
        ))}
      </View>
      <GuessLine itemised={itemised} question="chores" people={people} />
    </View>
  );
}
