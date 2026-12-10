import { View } from "react-native";

import { AI_AUTO_DETECT } from "@flatsby/validators/expenses/categories";

import type { CategoryLook } from "~/components/categories/useCategories";
import type {
  BottomSheetPickerItem,
  BottomSheetPickerTriggerProps,
} from "~/lib/ui/bottom-sheet-picker";
import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { useCategories } from "~/components/categories/useCategories";
import { BottomSheetPickerTrigger } from "~/lib/ui/bottom-sheet-picker";

export interface ExpenseCategoryPickerProps extends Omit<
  BottomSheetPickerTriggerProps,
  "items" | "title" | "triggerTitle" | "iconButton"
> {
  value?: string;
  onChange: (value: string | undefined) => void;
  autoDetect: boolean;
}

const pickerItem = (category: CategoryLook): BottomSheetPickerItem => ({
  id: category.key,
  title: category.label,
  description: category.description ?? undefined,
  icon: (
    <View className="flex items-center justify-center">
      <CategoryLookIcon category={category} size={14} />
    </View>
  ),
});

export function ExpenseCategoryPicker({
  value,
  onChange,
  autoDetect,
  ...props
}: ExpenseCategoryPickerProps) {
  const { ai, getExpense, expenseOptions } = useCategories("expense");
  const selected = value === undefined ? ai : getExpense(value);
  const options = expenseOptions();
  const offered = [
    ...(autoDetect ? [ai] : []),
    ...options,
    ...(options.some(({ key }) => key === selected.key) || selected === ai
      ? []
      : [selected]),
  ];

  return (
    <BottomSheetPickerTrigger
      items={offered.map(pickerItem)}
      selectedId={selected.key}
      onSelect={(item) =>
        onChange(item.id === AI_AUTO_DETECT ? undefined : item.id)
      }
      triggerTitle={selected.label}
      {...props}
    />
  );
}
