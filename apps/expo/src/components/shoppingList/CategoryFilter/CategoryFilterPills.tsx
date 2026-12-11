import { ScrollView } from "react-native";
import { useTranslations } from "use-intl";

import type { CategoryLook } from "~/components/categories/useCategories";
import { CategoryBadge } from "~/components/categories/CategoryBadge";
import { Badge } from "~/lib/ui/badge";

interface CategoryFilterPillsProps {
  categories: CategoryLook[];
  counts: Record<string, number | undefined>;
  total: number | undefined;
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function CategoryFilterPills({
  categories,
  counts,
  total,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterPillsProps) {
  const t = useTranslations("shoppingList.filter");
  if (total === 0) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 px-4 pb-2"
      keyboardShouldPersistTaps="handled"
    >
      <Badge
        testID="category-filter-all"
        variant={selectedCategory ? "outline" : "default"}
        onPress={() => onSelectCategory(null)}
        label={t("all")}
        size="xl"
        count={total && total > 0 ? total : undefined}
      />

      {categories.map((category) => {
        const categoryId = category.key;
        const count = counts[categoryId] ?? 0;
        const isSelected = selectedCategory === categoryId;

        return (
          <CategoryBadge
            key={categoryId}
            testID={`category-filter-${categoryId}`}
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
  );
}
