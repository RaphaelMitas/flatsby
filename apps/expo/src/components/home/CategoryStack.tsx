import { View } from "react-native";

import { topCategories } from "@flatsby/validators/categories";

import { CategoryCircle } from "~/components/categories/CategoryCircle";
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
            <CategoryCircle category={category} />
          </View>
        );
      })}
    </View>
  );
}
