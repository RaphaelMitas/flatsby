import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Textarea } from "@flatsby/ui/textarea";

export function ShoppingListItemAddForm({
  value,
  onEnter,
  onClear,
  clearable,
  error,
  ...props
}: Omit<ComponentProps<typeof Textarea>, "value"> & {
  value: string;
  onEnter: () => void;
  onClear: () => void;
  clearable: boolean;
  error: string | undefined;
}) {
  const t = useTranslations();
  const label = t("shoppingList.item.addOrFind");

  return (
    <div className="px-4 pb-2">
      <div className="relative">
        <Textarea
          data-testid="shopping-list-item-input"
          aria-label={label}
          aria-invalid={error !== undefined}
          placeholder={label}
          enterKeyHint="done"
          rows={value.split("\n").length}
          value={value}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") onClear();
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            onEnter();
          }}
          className="field-sizing-content max-h-40 min-h-10 resize-none py-1.5 pr-10 md:py-2"
          {...props}
        />
        {clearable && (
          <button
            type="button"
            aria-label={t("expenses.filter.clearSearch")}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClear}
            className="text-muted-foreground hover:text-foreground absolute top-0 right-0 grid size-10 cursor-pointer place-items-center"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {error && <p className="text-destructive pt-1 text-sm">{error}</p>}
    </div>
  );
}
