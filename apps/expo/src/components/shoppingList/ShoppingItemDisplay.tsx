import { Text, View } from "react-native";

import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { useCategories } from "~/components/categories/useCategories";
import { Card, CardContent } from "~/lib/ui/card";
import { Checkbox } from "~/lib/ui/checkbox";
import Icon from "~/lib/ui/custom/icons/Icon";
import { cn } from "~/lib/utils";

export interface ShoppingItemDisplayProps {
  name: string;
  completed: boolean;
  categoryId: string | null;
  onCheckedChange: (checked: boolean) => void;
  unsynced?: boolean;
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
  className,
  checkboxTestID,
  testID,
}: ShoppingItemDisplayProps) {
  const { get } = useCategories("shopping");
  const category = categoryId ? get(categoryId) : null;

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
        {category && (
          <View className="flex-row items-center gap-2">
            <CategoryLookIcon category={category} size={20} />
            <Text className={cn("text-xs font-medium", category.color)}>
              {category.label}
            </Text>
          </View>
        )}
      </CardContent>
    </Card>
  );
}
