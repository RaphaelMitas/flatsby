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
  const { ai, pickable, get } = useCategories("shopping");
  const selected = value === undefined ? undefined : get(value);
  const displayTitle =
    triggerTitle ?? selected?.label ?? t("common.selectCategory");

  return (
    <BottomSheetPickerTrigger
      items={[ai, ...pickable(value)].map(pickerItem)}
      selectedId={selected?.key}
      onSelect={(item) => onChange?.(item.id)}
      triggerTitle={displayTitle}
      iconButton={iconButton}
      {...props}
    />
  );
};

CategoryPicker.displayName = "CategoryPicker";
