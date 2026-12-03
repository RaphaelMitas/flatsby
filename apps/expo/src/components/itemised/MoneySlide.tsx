import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { expenseCategoryGroupColorKeys } from "@flatsby/validators/expenses/categories";
import { categoryFillOnDarkColorMap } from "@flatsby/validators/expenses/category-colors";
import { formatWholeCurrency, legendRows } from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { Divider, Huge, Kicker, LegendRow, Mid } from "./StoryText";

export function MoneySlide({
  itemised,
  people,
}: {
  itemised: Itemised;
  people: StoryPeople;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { total, categories, settlements, yourShare } = itemised.spending;
  const money = (cents: number) =>
    formatWholeCurrency(cents, itemised.currency, locale);
  const segments = legendRows(categories).map(({ category, total: cents }) =>
    category === "rest"
      ? {
          category,
          label: t("itemised.money.rest"),
          fill: categoryFillOnDarkColorMap.zinc,
          cents,
        }
      : {
          category,
          label: t(`expenseCategories.groups.${category}`),
          fill: categoryFillOnDarkColorMap[
            expenseCategoryGroupColorKeys[category]
          ],
          cents,
        },
  );

  return (
    <View className="flex-1">
      <Kicker>{t("itemised.money.kicker")}</Kicker>
      <View className="mt-2.5">
        <Huge>{money(total)}</Huge>
      </View>
      <Animated.View
        entering={FadeIn.delay(200).duration(500)}
        className="my-4 h-3.5 flex-row gap-0.5 overflow-hidden rounded-md"
      >
        {segments.map(({ category, fill, cents }) => (
          <View
            key={category}
            className={cn("h-full", fill)}
            style={{ flex: cents }}
          />
        ))}
      </Animated.View>
      <View className="gap-2.5">
        {segments.map(({ category, label, fill, cents }) => (
          <LegendRow
            key={category}
            fill={fill}
            label={label}
            value={money(cents)}
          />
        ))}
      </View>
      <GuessLine itemised={itemised} question="spent" people={people} />
      <View className="flex-1" />
      <View className="mb-2 flex-row items-center gap-1.5">
        <Icon name="lock" size={12} color="muted-foreground" />
        <Text className="text-muted-foreground text-xs">
          {t("itemised.money.private")}
        </Text>
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-foreground text-base">
          {t("itemised.money.yourShare")}
        </Text>
        <Mid>{money(yourShare)}</Mid>
      </View>
      {settlements > 0 && (
        <>
          <Divider />
          <LegendRow
            label={t("itemised.money.settled")}
            value={t("itemised.money.settledBody", { count: settlements })}
          />
        </>
      )}
    </View>
  );
}
