import { View } from "react-native";

import { topCategories } from "@flatsby/validators/categories";

import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { useCategories } from "~/components/categories/useCategories";
import { cn } from "~/lib/utils";

const MAX_CATEGORIES = 4;

export function CategoryStack({
  counts,
}: {
  counts: Record<string, number | undefined>;
}) {
  const { get } = useCategories("shopping");
  return (
    <View className="flex-row">
      {topCategories(counts, MAX_CATEGORIES).map((categoryId, index) => {
        const category = get(categoryId);
        return (
          <View
            key={categoryId}
            className={cn("bg-card rounded-full p-0.5", index > 0 && "-ml-2")}
          >
            <View
              className={cn(
                "h-8 w-8 items-center justify-center rounded-full",
                category.bgColor,
              )}
            >
              <CategoryLookIcon category={category} size={16} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
