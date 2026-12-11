import type { BottomSheetPickerTriggerProps } from "~/lib/ui/bottom-sheet-picker";
import { categoryPickerItem } from "~/components/categories/categoryPickerItem";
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

export function ExpenseCategoryPicker({
  value,
  onChange,
  autoDetect,
  ...props
}: ExpenseCategoryPickerProps) {
  const { ai, getExpense, expenseOptions } = useCategories("expense");
  const selected = getExpense(value);
  const options = expenseOptions(value);
  const offered = autoDetect ? [ai, ...options] : options;

  return (
    <BottomSheetPickerTrigger
      items={offered.map((category) => categoryPickerItem(category, 14))}
      selectedId={selected.key}
      onSelect={(item) => onChange(item.id === ai.key ? undefined : item.id)}
      triggerTitle={selected.label}
      {...props}
    />
  );
}
