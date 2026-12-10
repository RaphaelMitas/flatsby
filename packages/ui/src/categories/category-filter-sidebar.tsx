"use client";

import { useTranslations } from "use-intl";

import type { CategoryPresentation } from "./category-presentation";
import { cn } from "..";
import { Badge } from "../badge";
import { Button } from "../button";
import { ScrollArea } from "../scroll-area";

interface CategoryFilterSidebarProps {
  categories: CategoryPresentation[];
  counts: Record<string, number>;
  total: number | undefined;
  selectedCategory: string | null;
  onSelectCategory: (categoryKey: string | null) => void;
}

export function CategoryFilterSidebar({
  categories,
  counts,
  total,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterSidebarProps) {
  const t = useTranslations();
  const availableCategories = categories.filter(
    (category) =>
      (counts[category.key] ?? 0) > 0 || category.key === selectedCategory,
  );

  if (total === 0) {
    return null;
  }

  return (
    <div className="border-border h-full w-56 border-r">
      <ScrollArea className="h-full">
        <div className="space-y-1 p-4">
          <Button
            variant={selectedCategory === null ? "default" : "ghost"}
            size="sm"
            onClick={() => onSelectCategory(null)}
            className="w-full justify-between"
            data-testid="category-filter-all"
          >
            {t("shoppingList.filter.allItems")}
            {total && total > 0 && (
              <Badge
                variant={selectedCategory === null ? "secondary" : "outline"}
              >
                {total}
              </Badge>
            )}
          </Button>

          {availableCategories.map((category) => {
            const count = counts[category.key] ?? 0;
            const isSelected = selectedCategory === category.key;

            return (
              <Button
                key={category.key}
                variant={isSelected ? "default" : "ghost"}
                size="sm"
                onClick={() => onSelectCategory(category.key)}
                className="w-full justify-between"
                data-testid={`category-filter-${category.key}`}
              >
                <span className="flex items-center gap-2">
                  <category.Icon
                    className={cn(
                      "h-4 w-4",
                      isSelected
                        ? "text-primary-foreground"
                        : category.classes.text,
                    )}
                  />
                  {category.label}
                </span>
                {count > 0 && (
                  <Badge variant={isSelected ? "secondary" : "outline"}>
                    {count}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
