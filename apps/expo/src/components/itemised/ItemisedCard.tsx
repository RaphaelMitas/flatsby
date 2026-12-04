import type { CategoryId } from "@flatsby/validators/categories";
import type { Itemised } from "@flatsby/validators/itemised";
import type { SharedValue } from "react-native-reanimated";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useIsFocused } from "expo-router";
import { useTranslations } from "use-intl";

import {
  CARD_DOTS,
  cardDots,
  MOTION,
  shoppingFill,
} from "@flatsby/validators/itemised";

import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { Pop, pulse, Rise } from "./motion";

const GLOW_EVERY_MS = 3000;
const GLOW_SCALE = 1.35;
const GLOW_MS = 600;

const GRID = Array.from({ length: CARD_DOTS.rows }, (_, row) =>
  Array.from(
    { length: CARD_DOTS.columns },
    (_, column) => row * CARD_DOTS.columns + column,
  ),
);

function Dot({
  index,
  category,
  glowAt,
  glow,
}: {
  index: number;
  category: CategoryId | undefined;
  glowAt: SharedValue<number>;
  glow: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: glowAt.get() === index ? glow.get() : 1 }],
  }));

  return (
    <Animated.View
      className={cn(
        "size-2 rounded-full",
        category ? shoppingFill(category) : "bg-zinc-800",
      )}
      style={style}
    />
  );
}

export function ItemisedCard({
  itemised,
  onPress,
}: {
  itemised: Itemised;
  onPress: () => void;
}) {
  const t = useTranslations();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const dots = cardDots(itemised.items);
  const glowAt = useSharedValue(-1);
  const glow = useSharedValue(1);

  useEffect(() => {
    if (!focused || reduced || dots.length === 0) return;
    const timer = setInterval(() => {
      glowAt.set(Math.floor(Math.random() * dots.length));
      glow.set(pulse(GLOW_SCALE, GLOW_MS));
    }, GLOW_EVERY_MS);
    return () => clearInterval(timer);
  }, [focused, reduced, dots.length, glowAt, glow]);

  return (
    <Pressable
      testID="home-card-itemised"
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-4 rounded-3xl border border-zinc-950 bg-zinc-950 p-4 active:opacity-80 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <View className="flex-1 gap-1">
        <Rise delay={0}>
          <Text className="text-2xl font-extrabold tracking-tight text-zinc-50">
            {t("itemised.card", { year: itemised.year })}
          </Text>
        </Rise>
        <Rise delay={MOTION.stagger}>
          <Text className="text-sm text-zinc-400">
            {t("itemised.cardBody")}
          </Text>
        </Rise>
        <View className="mt-3 size-8 items-center justify-center rounded-full bg-zinc-50">
          <Icon name="play" size={14} className="text-zinc-950" />
        </View>
      </View>
      <View className="gap-1">
        {GRID.map((row, rowIndex) => (
          <Pop
            key={row[0]}
            delay={(rowIndex * MOTION.stagger) / 2}
            className="flex-row gap-1"
          >
            {row.map((index) => (
              <Dot
                key={index}
                index={index}
                category={dots[index]}
                glowAt={glowAt}
                glow={glow}
              />
            ))}
          </Pop>
        ))}
      </View>
    </Pressable>
  );
}
