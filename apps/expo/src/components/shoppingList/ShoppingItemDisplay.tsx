import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import { Text, View } from "react-native";

import type { CategoryLook } from "~/components/categories/useCategories";
import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { Card, CardContent } from "~/lib/ui/card";
import { Checkbox } from "~/lib/ui/checkbox";
import Icon from "~/lib/ui/custom/icons/Icon";
import { NewDot } from "~/lib/ui/new-dot";
import { cn } from "~/lib/utils";
import { ClaimerAvatar } from "./ClaimerAvatar";

export interface ShopRow {
  isNew: boolean;
}

export interface ShoppingItemDisplayProps {
  name: string;
  completed: boolean;
  category: CategoryLook;
  shopRow?: ShopRow;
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
  category,
  shopRow,
  onCheckedChange,
  unsynced,
  claimer,
  claimedBy,
  className,
  checkboxTestID,
  testID,
}: ShoppingItemDisplayProps) {
  const content = (
    <>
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
        <ClaimerAvatar
          testID={testID && `${testID}-claimed`}
          accessible
          accessibilityRole="image"
          accessibilityLabel={claimedBy}
          claimer={claimer}
        />
      )}
    </>
  );

  if (shopRow)
    return (
      <View
        testID={testID}
        className="bg-background flex-row items-center gap-2"
      >
        {content}
        <View className="w-4 items-center">
          {shopRow.isNew && <NewDot testID={testID && `${testID}-new`} />}
        </View>
      </View>
    );

  return (
    <Card testID={testID}>
      <CardContent
        className={cn("flex-row items-center gap-2 py-0 pr-3 pl-0", className)}
      >
        {content}
        <View className="flex-row items-center gap-2">
          <CategoryLookIcon category={category} size={20} />
          {!claimer && (
            <Text className={cn("text-xs font-medium", category.color)}>
              {category.label}
            </Text>
          )}
        </View>
      </CardContent>
    </Card>
  );
}
