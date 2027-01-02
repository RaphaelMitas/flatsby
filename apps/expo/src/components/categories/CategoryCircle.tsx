import { View } from "react-native";

import type { CategoryLook } from "./useCategories";
import { cn } from "~/lib/utils";
import { CategoryLookIcon } from "./CategoryLookIcon";

export const CategoryCircle = ({ category }: { category: CategoryLook }) => (
  <View
    className={cn(
      "h-8 w-8 items-center justify-center rounded-full",
      category.bgColor,
    )}
  >
    <CategoryLookIcon category={category} size={16} />
  </View>
);
