import { Pressable, Text, View } from "react-native";

import type { IconProps } from "~/lib/ui/custom/icons/Icon";
import Icon from "~/lib/ui/custom/icons/Icon";

export function OptionRow({
  testID,
  icon,
  title,
  hint,
  onPress,
}: {
  testID: string;
  icon: IconProps["name"];
  title: string;
  hint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      className="border-border active:bg-muted flex-row items-center gap-3 rounded-lg border p-3"
    >
      <View className="bg-muted size-10 items-center justify-center rounded-lg">
        <Icon name={icon} size={20} color="foreground" />
      </View>
      <View className="flex-1">
        <Text className="text-foreground font-semibold">{title}</Text>
        {hint && <Text className="text-muted-foreground text-sm">{hint}</Text>}
      </View>
    </Pressable>
  );
}
