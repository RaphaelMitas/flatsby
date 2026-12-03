import type { ReactNode } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { cn } from "~/lib/utils";

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <Text className="text-muted-foreground text-sm font-medium">
      {children}
    </Text>
  );
}

export function Huge({ children }: { children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.duration(400)}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className="text-foreground text-7xl font-extrabold tracking-tighter"
      >
        {children}
      </Text>
    </Animated.View>
  );
}

export function Big({ children }: { children: ReactNode }) {
  return (
    <Text className="text-foreground text-5xl font-extrabold tracking-tighter">
      {children}
    </Text>
  );
}

export function Mid({ children }: { children: ReactNode }) {
  return (
    <Text className="text-foreground text-2xl font-bold tracking-tight">
      {children}
    </Text>
  );
}

export function Sub({ children }: { children: ReactNode }) {
  return <Text className="text-muted-foreground text-base">{children}</Text>;
}

export function Divider() {
  return <View className="bg-muted my-4 h-px" />;
}

export function LegendRow({
  fill,
  label,
  value,
}: {
  fill?: string;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-center gap-2.5">
      {fill && <View className={cn("size-2 rounded-full", fill)} />}
      <Text numberOfLines={1} className="text-foreground flex-1 text-base">
        {label}
      </Text>
      <Text className="text-muted-foreground text-base">{value}</Text>
    </View>
  );
}
