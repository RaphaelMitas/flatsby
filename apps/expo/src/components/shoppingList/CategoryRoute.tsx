import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { CategoryLook } from "~/components/categories/useCategories";
import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { cn } from "~/lib/utils";

const line = (isDrawn: boolean) => cn("w-0.5 flex-1", isDrawn && "bg-border");

export function RouteStop({
  category,
  isDone,
  isFirst,
  isLast,
}: {
  category: CategoryLook;
  isDone: boolean;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <View className="flex-row items-center gap-3 px-4">
      <View className="w-8 items-center">
        <View className="absolute inset-y-0 items-center">
          <View className={line(!isFirst)} />
          <View className={line(!isLast)} />
        </View>
        <View className="bg-background rounded-full">
          <View
            className={cn(
              "h-8 w-8 items-center justify-center rounded-full",
              category.bgColor,
            )}
          >
            <CategoryLookIcon category={category} size={16} />
          </View>
        </View>
      </View>
      <Text
        testID={`shopping-list-category-${category.key}`}
        accessibilityRole="header"
        className={cn(
          "flex-1 text-sm font-bold",
          isDone ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {category.label}
      </Text>
    </View>
  );
}

export function OnRoute({
  isLastStop,
  children,
}: {
  isLastStop: boolean;
  children: ReactNode;
}) {
  return (
    <View className="flex-row px-4">
      <View className="w-8 items-center">
        <View className={line(!isLastStop)} />
      </View>
      <View className="flex-1">{children}</View>
    </View>
  );
}
