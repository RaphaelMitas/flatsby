import type React from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import type { CategoryLook } from "~/components/categories/useCategories";
import type {
  BottomSheetPickerItem,
  BottomSheetPickerTriggerProps,
} from "~/lib/ui/bottom-sheet-picker";
import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { useCategories } from "~/components/categories/useCategories";
import { BottomSheetPickerTrigger } from "~/lib/ui/bottom-sheet-picker";

export interface CategoryPickerProps extends Omit<
  BottomSheetPickerTriggerProps,
  "items" | "title"
> {
  value?: string;
  onChange?: (value: string) => void;
}

const pickerItem = (category: CategoryLook): BottomSheetPickerItem => ({
  id: category.key,
  title: category.label,
  description: category.description ?? undefined,
  icon: (
    <View className="flex items-center justify-center">
      <CategoryLookIcon category={category} size={20} />
    </View>
  ),
});

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  value,
  onChange,
  triggerTitle,
  iconButton = false,
  ...props
}) => {
  const t = useTranslations();
  const { ai, visible, look, get } = useCategories("shopping");
  const offered = [ai, ...visible.map(look)];
  const selected =
    value === undefined
      ? undefined
      : (offered.find(({ key }) => key === value) ?? get(value));
  const categoryItems = (
    selected && !offered.includes(selected) && selected.key === value
      ? [...offered, selected]
      : offered
  ).map(pickerItem);
  const displayTitle =
    triggerTitle ?? selected?.label ?? t("common.selectCategory");

  return (
    <BottomSheetPickerTrigger
      items={categoryItems}
      selectedId={value}
      onSelect={(item) => onChange?.(item.id)}
      triggerTitle={displayTitle}
      iconButton={iconButton}
      {...props}
    />
  );
};

CategoryPicker.displayName = "CategoryPicker";
