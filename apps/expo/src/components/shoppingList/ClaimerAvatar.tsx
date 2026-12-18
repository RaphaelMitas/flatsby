import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import type { ViewProps } from "react-native";
import { View } from "react-native";

import { Avatar, AvatarFallback, AvatarImage } from "~/lib/ui/avatar";
import { cn } from "~/lib/utils";

export function ClaimerAvatar({
  claimer,
  large,
  ...props
}: ViewProps & { claimer: ItemClaimer; large?: boolean }) {
  return (
    <View
      {...props}
      className={cn(
        "rounded-full",
        claimer.mine && "border-primary border-2 p-0.5",
      )}
    >
      <Avatar className={large ? "h-10 w-10" : "h-6 w-6"}>
        {claimer.image && <AvatarImage src={claimer.image} />}
        <AvatarFallback
          className="bg-muted"
          textClassName={cn(
            "text-muted-foreground font-semibold",
            large ? "text-sm" : "text-xs",
          )}
        >
          {claimer.initial}
        </AvatarFallback>
      </Avatar>
    </View>
  );
}
