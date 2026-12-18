import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import type { ComponentProps } from "react";

import { cn } from "@flatsby/ui";
import { Avatar, AvatarFallback, AvatarImage } from "@flatsby/ui/avatar";

export function ClaimerAvatar({
  claimer,
  className,
  fallbackClassName,
  ...props
}: ComponentProps<typeof Avatar> & {
  claimer: ItemClaimer;
  fallbackClassName?: string;
}) {
  return (
    <Avatar
      {...props}
      className={cn(
        "h-6 w-6 self-center",
        claimer.mine && "outline-primary outline-2 outline-offset-2",
        className,
      )}
    >
      {claimer.image && <AvatarImage src={claimer.image} alt="" />}
      <AvatarFallback
        className={cn(
          "text-muted-foreground text-xs font-semibold",
          fallbackClassName,
        )}
      >
        {claimer.initial}
      </AvatarFallback>
    </Avatar>
  );
}
