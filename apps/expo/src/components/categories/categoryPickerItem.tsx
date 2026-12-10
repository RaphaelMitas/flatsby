import { View } from "react-native";

import type { CategoryLook } from "./useCategories";
import type { BottomSheetPickerItem } from "~/lib/ui/bottom-sheet-picker";
import { CategoryLookIcon } from "./CategoryLookIcon";

export const categoryPickerItem = (
  category: CategoryLook,
  iconSize: number,
): BottomSheetPickerItem => ({
  id: category.key,
  title: category.label,
  description: category.description ?? undefined,
  icon: (
    <View className="flex items-center justify-center">
      <CategoryLookIcon category={category} size={iconSize} />
    </View>
  ),
});
