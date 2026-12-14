import type { ViewProps } from "react-native";
import { Text, View } from "react-native";

import { cn } from "~/lib/utils";

export function ClaimerInitial({
  letter,
  mine,
  large,
  ...props
}: ViewProps & { letter: string; mine: boolean; large?: boolean }) {
  return (
    <View
      {...props}
      className={cn(
        "items-center justify-center rounded-full",
        large ? "size-10" : "size-6",
        mine ? "bg-primary" : "bg-muted",
      )}
    >
      <Text
        className={cn(
          "font-semibold",
          large ? "text-sm" : "text-xs",
          mine ? "text-primary-foreground" : "text-muted-foreground",
        )}
      >
        {letter}
      </Text>
    </View>
  );
}
