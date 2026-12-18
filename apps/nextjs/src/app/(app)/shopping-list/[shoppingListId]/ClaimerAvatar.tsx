import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import type { ComponentProps } from "react";

import { cn } from "@flatsby/ui";
import { UserAvatar } from "@flatsby/ui/user-avatar";

export function ClaimerAvatar({
  claimer,
  className,
  fallbackClassName,
  ...props
}: Omit<ComponentProps<typeof UserAvatar>, "name" | "image"> & {
  claimer: ItemClaimer;
}) {
  return (
    <UserAvatar
      {...props}
      name={claimer.name ?? "?"}
      image={claimer.image}
      className={cn(
        "self-center",
        claimer.mine && "outline-primary outline-2 outline-offset-2",
        className,
      )}
      fallbackClassName={cn(
        "bg-muted text-muted-foreground font-semibold",
        fallbackClassName,
      )}
    />
  );
}
