import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import { formatWholeCurrency } from "@flatsby/validators/expenses/formatting";
import { spendingLegend } from "@flatsby/validators/itemised";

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
  const { total, settlements, yourShare } = itemised.spending;
  const money = (cents: number) =>
    formatWholeCurrency(cents, itemised.currency, locale);
  const legend = spendingLegend(itemised.spending, t);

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
        {legend.map(({ key, fill, total: cents }) => (
          <View
            key={key}
            className={cn("h-full", fill)}
            style={{ flex: cents }}
          />
        ))}
      </Animated.View>
      <View className="gap-2.5">
        {legend.map(({ key, label, fill, total: cents }) => (
          <LegendRow key={key} fill={fill} label={label} value={money(cents)} />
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
