import type React from "react";
import { useTranslations } from "use-intl";

import type { BottomSheetPickerTriggerProps } from "~/lib/ui/bottom-sheet-picker";
import { categoryPickerItem } from "~/components/categories/categoryPickerItem";
import { useCategories } from "~/components/categories/useCategories";
import { BottomSheetPickerTrigger } from "~/lib/ui/bottom-sheet-picker";

export interface CategoryPickerProps extends Omit<
  BottomSheetPickerTriggerProps,
  "items" | "title"
> {
  value?: string;
  onChange?: (value: string) => void;
}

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
      items={[...pickable(value), ai].map((category) =>
        categoryPickerItem(category, 20),
      )}
      selectedId={selected?.key}
      onSelect={(item) => onChange?.(item.id)}
      triggerTitle={displayTitle}
      iconButton={iconButton}
      {...props}
    />
  );
};

CategoryPicker.displayName = "CategoryPicker";
