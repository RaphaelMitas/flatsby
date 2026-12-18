"use client";

import type { ComponentProps } from "react";

import { initials } from "@flatsby/validators/initials";

import { cn } from ".";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";

const sizeConfig = {
  xs: { className: "h-5 w-5", letters: 1, textClass: "text-[10px]" },
  sm: { className: "h-6 w-6", letters: 1, textClass: "text-xs" },
  md: { className: "h-8 w-8", letters: 2, textClass: "text-sm" },
  lg: { className: "h-10 w-10", letters: 2, textClass: "text-base" },
  xl: { className: "h-12 w-12", letters: 2, textClass: "text-lg" },
  "2xl": { className: "h-16 w-16", letters: 2, textClass: "text-xl" },
} as const;

type AvatarSize = keyof typeof sizeConfig;

interface UserAvatarProps extends ComponentProps<typeof Avatar> {
  name: string;
  image?: string | null;
  size?: AvatarSize;
  letters?: number;
  placeholder?: boolean;
  fallbackClassName?: string;
}

export function UserAvatar({
  name,
  image,
  size = "md",
  letters,
  placeholder,
  className,
  fallbackClassName,
  ...props
}: UserAvatarProps) {
  const config = sizeConfig[size];

  return (
    <Avatar
      {...props}
      className={cn(
        config.className,
        placeholder && "border-muted-foreground border border-dashed",
        className,
      )}
    >
      <AvatarImage src={image ?? undefined} alt={name} />
      <AvatarFallback
        className={cn(
          config.textClass,
          placeholder && "text-muted-foreground",
          fallbackClassName,
        )}
      >
        {initials(name, letters ?? config.letters)}
      </AvatarFallback>
    </Avatar>
  );
}
