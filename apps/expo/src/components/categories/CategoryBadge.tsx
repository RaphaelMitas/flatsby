import { Text } from "react-native";

import type { CategoryLook } from "./useCategories";
import type { BadgeProps } from "~/lib/ui/badge";
import { Badge, badgeVariants } from "~/lib/ui/badge";
import { cn } from "~/lib/utils";
import { CategoryLookIcon } from "./CategoryLookIcon";

interface CategoryBadgeProps extends Omit<
  BadgeProps,
  "icon" | "label" | "variant" | "children"
> {
  category: CategoryLook;
  iconSize: number;
  filled?: boolean;
}

export function CategoryBadge({
  category,
  iconSize,
  filled = true,
  size,
  className,
  ...props
}: CategoryBadgeProps) {
  return (
    <Badge
      icon={<CategoryLookIcon category={category} size={iconSize} />}
      variant="outline"
      size={size}
      className={cn(
        category.borderColor,
        filled && category.bgColor,
        className,
      )}
      {...props}
    >
      <Text
        className={badgeVariants({ size }).text({ className: category.color })}
      >
        {category.label}
      </Text>
    </Badge>
  );
}
