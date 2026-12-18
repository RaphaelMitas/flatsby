import type { DebtPerson } from "@flatsby/validators/expenses/formatting";

import { Avatar, AvatarFallback, AvatarImage } from "~/lib/ui/avatar";
import { cn } from "~/lib/utils";

interface MemberAvatarProps {
  person: DebtPerson;
  className?: string;
  fallbackClassName?: string;
  textClassName?: string;
}

export function MemberAvatar({
  person,
  className,
  fallbackClassName,
  textClassName,
}: MemberAvatarProps) {
  return (
    <Avatar className={className}>
      <AvatarImage src={person.image ?? undefined} />
      <AvatarFallback
        className={cn(
          person.placeholder &&
            "bg-muted border-muted-foreground border border-dashed",
          fallbackClassName,
        )}
        textClassName={cn(
          person.placeholder && "text-muted-foreground",
          textClassName,
        )}
      >
        {person.name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
