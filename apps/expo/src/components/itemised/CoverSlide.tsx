import { Text, View } from "react-native";
import Animated, { FadeInDown, SlideInDown } from "react-native-reanimated";
import { useTranslations } from "use-intl";

import { Button } from "~/lib/ui/button";
import FlatsbyCat from "~/lib/ui/custom/icons/FlatsbyCat";
import { useThemeColors } from "~/lib/utils";
import { Kicker, Sub } from "./StoryText";

const CAT_SIZE = 230;

export function CoverCat() {
  const { getColor } = useThemeColors();

  return (
    <Animated.View
      entering={SlideInDown.delay(300).springify().damping(16)}
      pointerEvents="none"
      className="absolute -bottom-36 self-center"
    >
      <FlatsbyCat size={CAT_SIZE} color={getColor("foreground")} animated />
    </Animated.View>
  );
}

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

  return (
    <View className="flex-1">
      <Kicker>{groupName}</Kicker>
      <Animated.View entering={FadeInDown.duration(500)} className="mt-5">
        <Text className="text-foreground text-6xl font-extrabold tracking-tighter">
          {t("itemised.title", { year })}
        </Text>
      </Animated.View>
      <View className="mt-5">
        <Sub>{t("itemised.coverBody")}</Sub>
      </View>
      <View className="flex-1" />
      <Button
        testID="itemised-start"
        title={t("itemised.start")}
        onPress={next}
        className="mb-28 h-12 rounded-xl"
        textClassName="font-semibold"
      />
    </View>
  );
}
