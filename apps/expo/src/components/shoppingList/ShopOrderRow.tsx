import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { ShoppingItemDisplayProps } from "./ShoppingItemDisplay";
import { Checkbox } from "~/lib/ui/checkbox";
import Icon from "~/lib/ui/custom/icons/Icon";
import { NewDot } from "~/lib/ui/new-dot";
import { cn } from "~/lib/utils";
import { ClaimerAvatar } from "./ClaimerAvatar";

type ShopOrderRowProps = Omit<
  ShoppingItemDisplayProps,
  "category" | "className"
> & { isNew: boolean };

export function ShopOrderRow({
  name,
  completed,
  onCheckedChange,
  unsynced,
  claimer,
  claimedBy,
  checkboxTestID,
  testID,
  isNew,
}: ShopOrderRowProps) {
  const t = useTranslations("shoppingList.order");

  return (
    <View testID={testID} className="bg-background flex-row items-center gap-2">
      <Checkbox
        testID={checkboxTestID}
        checked={completed}
        onCheckedChange={onCheckedChange}
      />
      <Text
        className={cn(
          "flex-1 text-base font-medium",
          completed ? "text-muted-foreground line-through" : "text-foreground",
        )}
      >
        {name}
      </Text>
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
      <View className="w-4 items-center">
        {isNew && (
          <NewDot
            testID={testID && `${testID}-new`}
            accessible
            accessibilityLabel={t("isNew")}
          />
        )}
      </View>
    </View>
  );
}
