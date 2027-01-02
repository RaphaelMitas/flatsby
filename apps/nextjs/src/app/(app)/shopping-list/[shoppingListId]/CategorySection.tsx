import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import { Check } from "lucide-react";

import { cn } from "@flatsby/ui";

import type { RowContext } from "./ShoppingListItem";
import { useCategories } from "~/hooks/use-categories";
import { ItemRow } from "./ShoppingListItem";

export function CategorySection({
  categoryId,
  items,
  context,
  landedId,
}: {
  categoryId: string;
  items: ShoppingListItem[];
  context: RowContext;
  landedId: number | undefined;
}) {
  const { label, Icon, classes } = useCategories("shopping").get(categoryId);
  const done = items.every((item) => item.completed);
  const Mark = done ? Check : Icon;

  return (
    <section
      data-testid={`shopping-list-category-${categoryId}`}
      className="group flex gap-3"
    >
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full transition-colors",
            done
              ? "bg-muted text-muted-foreground"
              : [classes.bg, classes.text],
          )}
        >
          <Mark className="size-4" />
        </span>
        <span className="bg-border w-px flex-1 group-last-of-type:hidden" />
      </div>
      <div className="min-w-0 flex-1 pb-1.5">
        <h2
          className={cn(
            "truncate py-1 text-sm font-semibold transition-colors",
            done && "text-muted-foreground",
          )}
        >
          {label}
        </h2>
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            context={context}
            landed={item.id === landedId}
          />
        ))}
      </div>
    </section>
  );
}
