"use client";

import type { UseExpenseFormProps } from "./useExpenseForm";
import { ExpenseFormContent } from "./ExpenseFormContent";
import { useExpenseForm } from "./useExpenseForm";

export function ExpenseFormInline(props: UseExpenseFormProps) {
  const formState = useExpenseForm(props);

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4 pt-2 lg:pt-4">
      <ExpenseFormContent formState={formState} />
    </div>
  );
}
