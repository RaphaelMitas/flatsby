import { ScrollView, View } from "react-native";
import { useTranslations } from "use-intl";

import type { CategoryLook } from "~/components/categories/useCategories";
import { CategoryBadge } from "~/components/categories/CategoryBadge";
import { Badge } from "~/lib/ui/badge";

interface CategoryFilterSidebarProps {
  categories: CategoryLook[];
  counts: Record<string, number | undefined>;
  total: number | undefined;
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function CategoryFilterSidebar({
  categories,
  counts,
  total,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterSidebarProps) {
  const t = useTranslations("shoppingList.filter");
  if (total === 0) {
    return null;
  }

  return (
    <View className="border-border h-full w-56 border-r">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-1 p-4"
      >
        <Badge
          size="xl"
          onPress={() => onSelectCategory(null)}
          label={t("allItems")}
          variant={selectedCategory ? "outline" : "default"}
          count={total && total > 0 ? total : undefined}
        />

        {categories.map((category) => {
          const categoryId = category.key;
          const count = counts[categoryId] ?? 0;
          const isSelected = selectedCategory === categoryId;

          return (
            <CategoryBadge
              key={categoryId}
              category={category}
              iconSize={20}
              size="xl"
              filled={isSelected}
              onPress={() => onSelectCategory(categoryId)}
              count={count > 0 ? count : undefined}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}
