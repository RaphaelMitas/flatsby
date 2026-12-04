import { Text, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useTranslations } from "use-intl";

import { Button } from "~/lib/ui/button";
import FlatsbyCat from "~/lib/ui/custom/icons/FlatsbyCat";
import { useThemeColors } from "~/lib/utils";
import { after, Rise, useEntrance } from "./motion";
import { Kicker, Sub } from "./StoryText";

const CAT_SIZE = 230;
const CAT_RISE_MS = 800;

export function CoverCat() {
  const { getColor } = useThemeColors();
  const progress = useEntrance(after(3), CAT_RISE_MS);
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * CAT_SIZE }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      className="absolute -bottom-36 self-center"
      style={rise}
    >
      <FlatsbyCat size={CAT_SIZE} color={getColor("foreground")} />
    </Animated.View>
  );
}

const titleClass = "text-foreground text-6xl font-extrabold tracking-tighter";

export function CoverSlide({
  groupName,
  year,
  next,
}: {
  groupName: string;
  year: number;
  next: () => void;
}) {
  const t = useTranslations();
  const [lead = "", ...rest] = t("itemised.title", { year }).split(" ");

  return (
    <View className="flex-1">
      <Rise delay={after(0)}>
        <Kicker>{groupName}</Kicker>
      </Rise>
      <Rise delay={after(1)} className="mt-5">
        <Text className={titleClass}>{lead}</Text>
      </Rise>
      <Rise delay={after(2)}>
        <Text className={titleClass}>{rest.join(" ")}</Text>
      </Rise>
      <Rise delay={after(3)} className="mt-5">
        <Sub>{t("itemised.coverBody")}</Sub>
      </Rise>
      <View className="flex-1" />
      <Rise delay={after(4)} className="mb-28">
        <Button
          testID="itemised-start"
          title={t("itemised.start")}
          onPress={next}
          className="h-12 rounded-xl"
          textClassName="font-semibold"
        />
      </Rise>
    </View>
  );
}
