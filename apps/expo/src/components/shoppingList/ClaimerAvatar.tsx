import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import type { ViewProps } from "react-native";
import { View } from "react-native";

import { MemberAvatar } from "~/components/expenses/MemberAvatar";
import { cn } from "~/lib/utils";

export function ClaimerAvatar({
  claimer,
  large,
  ...props
}: ViewProps & { claimer: ItemClaimer; large?: boolean }) {
  return (
    <View {...props}>
      <MemberAvatar
        person={{ name: claimer.name ?? "?", image: claimer.image }}
        className={large ? "h-10 w-10" : "h-6 w-6"}
        fallbackClassName="bg-muted"
        textClassName={cn(
          "text-muted-foreground font-semibold",
          large ? "text-sm" : "text-xs",
        )}
      />
      {claimer.mine && (
        <View className="border-primary absolute -inset-1 rounded-full border-2" />
      )}
    </View>
  );
}
