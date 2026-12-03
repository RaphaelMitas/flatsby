import type { CategoryIdWithAiAutoSelect } from "@flatsby/validators/categories";
import type { CategoryColorVariant } from "@flatsby/validators/expenses/category-colors";
import type React from "react";
import { useMemo } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { msg } from "@flatsby/i18n/message-key";
import {
  categorysIdWithAiAutoSelect,
  shoppingCategoryColorKeys,
} from "@flatsby/validators/categories";
import {
  categoryBgColorMap,
  categoryBorderColorMap,
  getCategoryTextColor,
} from "@flatsby/validators/expenses/category-colors";

import type {
  BottomSheetPickerItem,
  BottomSheetPickerTriggerProps,
} from "~/lib/ui/bottom-sheet-picker";
import type { IconProps } from "~/lib/ui/custom/icons/Icon";
import { BottomSheetPickerTrigger } from "~/lib/ui/bottom-sheet-picker";
import Icon from "~/lib/ui/custom/icons/Icon";

const iconSize = 20 as const;

const CATEGORY_ICONS: Record<CategoryIdWithAiAutoSelect, IconProps["name"]> = {
  "ai-auto-select": "wand-sparkles",
  produce: "carrot",
  "meat-seafood": "beef",
  dairy: "milk",
  bakery: "cake-slice",
  "frozen-foods": "snowflake",
  beverages: "cup-soda",
  snacks: "cookie",
  pantry: "package",
  "personal-care": "bath",
  household: "house",
  other: "circle-off",
};

export const getCategoryData = ({
  categoryId,
  colorVariant = "default",
}: {
  categoryId: CategoryIdWithAiAutoSelect;
  colorVariant?: CategoryColorVariant;
}) => {
  const colorKey = shoppingCategoryColorKeys[categoryId];
  const color = getCategoryTextColor(colorKey, colorVariant);
  const bgColor = categoryBgColorMap[colorKey];
  const borderColor = categoryBorderColorMap[colorKey];

  return {
    name: msg(`shoppingCategories.names.${categoryId}`),
    color,
    bgColor,
    borderColor,
    colorKey,
    iconName: CATEGORY_ICONS[categoryId],
    icon: (
      <Icon
        name={CATEGORY_ICONS[categoryId]}
        size={iconSize}
        className={color}
      />
    ),
    description: msg(`shoppingCategories.descriptions.${categoryId}`),
  };
};

export interface CategoryPickerProps extends Omit<
  BottomSheetPickerTriggerProps,
  "items" | "title"
> {
  value?: CategoryIdWithAiAutoSelect;
  onChange?: (value: CategoryIdWithAiAutoSelect) => void;
  excludeCategories?: CategoryIdWithAiAutoSelect[];
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  value,
  onChange,
  excludeCategories = [],
  triggerTitle,
  iconButton = false,
  ...props
}) => {
  const t = useTranslations();
  const categoryItems = useMemo<BottomSheetPickerItem[]>(() => {
    return categorysIdWithAiAutoSelect
      .filter((categoryId) => !excludeCategories.includes(categoryId))
      .map((categoryId) => {
        const categoryData = getCategoryData({ categoryId });
        return {
          id: categoryId,
          title: t(categoryData.name),
          description: t(categoryData.description),
          icon: (
            <View className="flex items-center justify-center">
              {categoryData.icon}
            </View>
          ),
        };
      });
  }, [excludeCategories, t]);

  const handleSelect = (item: BottomSheetPickerItem) => {
    onChange?.(item.id as CategoryIdWithAiAutoSelect);
  };

  const selectedCategory = value
    ? getCategoryData({ categoryId: value })
    : null;
  const displayTitle =
    triggerTitle ??
    (selectedCategory ? t(selectedCategory.name) : t("common.selectCategory"));

  return (
    <BottomSheetPickerTrigger
      items={categoryItems}
      selectedId={value}
      onSelect={handleSelect}
      triggerTitle={displayTitle}
      iconButton={iconButton}
      {...props}
    />
  );
};

CategoryPicker.displayName = "CategoryPicker";
