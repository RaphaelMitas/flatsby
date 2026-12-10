import { Pressable, Text, View } from "react-native";

import type { IconProps } from "~/lib/ui/custom/icons/Icon";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";

interface SettingsItemProps {
  title: string;
  subtitle?: string;
  value?: string;
  iconName: IconProps["name"];
  iconClassName?: string;
  iconBackgroundClassName?: string;
  onPress?: () => void;
  variant?: "default" | "destructive";
  rightContent?: React.ReactNode;
  testID?: string;
}

export const SettingsItem = ({
  title,
  subtitle,
  value,
  iconName,
  iconClassName,
  iconBackgroundClassName,
  onPress,
  variant = "default",
  rightContent,
  testID,
}: SettingsItemProps) => {
  const isDestructive = variant === "destructive";

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      className={`border-border bg-card active:bg-muted flex-row items-center justify-between gap-3 border-b px-4 py-3 ${
        isDestructive ? "bg-destructive/10" : ""
      }`}
    >
      <View className="flex-1 flex-row items-center gap-3">
        <View
          className={cn(
            "h-8 w-8 items-center justify-center rounded-full",
            isDestructive
              ? "bg-destructive/20"
              : (iconBackgroundClassName ?? "bg-muted"),
          )}
        >
          <Icon
            name={iconName}
            size={16}
            color={
              isDestructive
                ? "destructive"
                : iconClassName
                  ? undefined
                  : "foreground"
            }
            className={iconClassName}
          />
        </View>
        <View className="flex-1">
          <Text
            className={`text-base font-medium ${
              isDestructive ? "text-destructive" : "text-foreground"
            }`}
          >
            {title}
          </Text>
          {subtitle && (
            <Text className="text-muted-foreground text-sm">{subtitle}</Text>
          )}
        </View>
      </View>
      {value && (
        <Text className="text-muted-foreground text-base">{value}</Text>
      )}
      {!rightContent ? (
        <Icon
          name="chevron-right"
          size={16}
          className="text-muted-foreground"
        />
      ) : (
        rightContent
      )}
    </Pressable>
  );
};
