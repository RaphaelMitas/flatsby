import type { ItemClaimer } from "@flatsby/validators/shopping-list";
import { Text, View } from "react-native";

import type { CategoryLook } from "~/components/categories/useCategories";
import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { Card, CardContent } from "~/lib/ui/card";
import { Checkbox } from "~/lib/ui/checkbox";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";
import { ClaimerInitial } from "./ClaimerInitial";

export interface ShoppingItemDisplayProps {
  name: string;
  completed: boolean;
  category: CategoryLook;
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
  onCheckedChange,
  unsynced,
  claimer,
  claimedBy,
  className,
  checkboxTestID,
  testID,
}: ShoppingItemDisplayProps) {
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
          <ClaimerInitial
            testID={testID && `${testID}-claimed`}
            accessible
            accessibilityRole="image"
            accessibilityLabel={claimedBy}
            letter={claimer.initial}
            mine={claimer.mine}
          />
        )}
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
