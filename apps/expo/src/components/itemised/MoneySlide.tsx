import type { Itemised } from "@flatsby/validators/itemised";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { formatWholeCurrency } from "@flatsby/validators/expenses/formatting";
import { MOTION, spendingLegend } from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { GuessLine } from "./GuessLine";
import { after, COUNTED, CountUp, Grow, Rise } from "./motion";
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
  const segment = MOTION.grow / Math.max(1, legend.length);
  const footer = COUNTED + after(2);

  return (
    <View className="flex-1">
      <Rise delay={after(0)}>
        <Kicker>{t("itemised.money.kicker")}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-2.5">
        <CountUp target={total} delay={after(1)}>
          {(cents) => <Huge>{money(cents)}</Huge>}
        </CountUp>
      </Rise>
      <View className="my-4 h-3.5 flex-row gap-0.5 overflow-hidden rounded-md">
        {legend.map(({ key, fill, total: cents }, index) => (
          <Grow
            key={key}
            delay={after(2) + index * segment}
            duration={segment}
            className={cn("h-full", fill)}
            style={{ flex: cents }}
          />
        ))}
      </View>
      <View className="gap-2.5">
        {legend.map(({ key, label, fill, total: cents }, index) => (
          <Rise key={key} delay={after(3 + index)}>
            <LegendRow fill={fill} label={label} value={money(cents)} />
          </Rise>
        ))}
      </View>
      <GuessLine itemised={itemised} question="spent" people={people} />
      <View className="flex-1" />
      <Rise delay={footer}>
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
          <CountUp target={yourShare} delay={footer}>
            {(cents) => <Mid>{money(cents)}</Mid>}
          </CountUp>
        </View>
      </Rise>
      {settlements > 0 && (
        <Rise delay={footer + MOTION.stagger}>
          <Divider />
          <LegendRow
            label={t("itemised.money.settled")}
            value={t("itemised.money.settledBody", { count: settlements })}
          />
        </Rise>
      )}
    </View>
  );
}
