import type { CategoryIdWithAiAutoSelect } from "@flatsby/validators/categories";
import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Card, CardContent } from "~/lib/ui/card";
import { Checkbox } from "~/lib/ui/checkbox";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { getCategoryData } from "./ShoppingListCategory";

export interface ShoppingItemDisplayProps {
  name: string;
  completed: boolean;
  categoryId: CategoryIdWithAiAutoSelect | null;
  onCheckedChange: (checked: boolean) => void;
  unsynced?: boolean;
  claimer?: ItemClaimer | null;
  claimedBy?: string;
  className?: string;
  checkboxTestID?: string;
  testID?: string;
}

export function ShoppingItemDisplay({
  name,
  completed,
  categoryId,
  onCheckedChange,
  unsynced,
  claimer,
  claimedBy,
  className,
  checkboxTestID,
  testID,
}: ShoppingItemDisplayProps) {
  const t = useTranslations();
  const categoryData = categoryId ? getCategoryData({ categoryId }) : null;

  return (
    <Card testID={testID}>
      <CardContent
        className={cn("flex-row items-center gap-2 py-0 pr-3 pl-0", className)}
      >
        <Checkbox
          testID={checkboxTestID}
          checked={completed}
          onCheckedChange={onCheckedChange}
        />
        <View className="flex-1">
          <Text
            className={cn(
              "text-base font-medium",
              completed
                ? "text-muted-foreground line-through"
                : "text-foreground",
            )}
          >
            {name}
          </Text>
        </View>
        {unsynced && (
          <View testID={testID && `${testID}-unsynced`}>
            <Icon name="clock" size={14} color="muted-foreground" />
          </View>
        )}
        {claimer && (
          <View
            testID={testID && `${testID}-claimed`}
            accessible
            accessibilityRole="image"
            accessibilityLabel={claimedBy}
            className={cn(
              "size-6 items-center justify-center rounded-full",
              claimer.mine ? "bg-primary" : "bg-muted",
            )}
          >
            <Text
              className={cn(
                "text-xs font-semibold",
                claimer.mine
                  ? "text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {claimer.initial}
            </Text>
          </View>
        )}
        {categoryData && (
          <View className="flex-row items-center gap-2">
            {categoryData.icon}
            {!claimer && (
              <Text className={cn("text-xs font-medium", categoryData.color)}>
                {t(categoryData.name)}
              </Text>
            )}
          </View>
        )}
      </CardContent>
    </Card>
  );
}
