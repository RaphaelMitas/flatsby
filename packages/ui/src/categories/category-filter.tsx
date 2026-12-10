"use client";

import { useTranslations } from "use-intl";

import type { CategoryPresentation } from "./category-presentation";
import { cn } from "..";
import { Badge } from "../badge";
import { Button } from "../button";

interface CategoryFilterProps {
  categories: CategoryPresentation[];
  counts: Record<string, number>;
  total: number | undefined;
  selectedCategory: string | null;
  onSelectCategory: (categoryKey: string | null) => void;
}

export function CategoryFilter({
  categories,
  counts,
  total,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  const t = useTranslations();
  const availableCategories = categories.filter(
    (category) =>
      (counts[category.key] ?? 0) > 0 || category.key === selectedCategory,
  );

  if (total === 0) {
    return null;
  }

  return (
    <div className="flex gap-2 overflow-x-auto px-4 pb-2">
      <Button
        variant={selectedCategory === null ? "default" : "outline"}
        size="sm"
        onClick={() => onSelectCategory(null)}
        className="shrink-0 rounded-full"
        data-testid="category-filter-all"
      >
        {t("shoppingList.filter.all")}
        {total && total > 0 && (
          <Badge
            variant={selectedCategory === null ? "secondary" : "outline"}
            className={cn(
              "ml-1 px-1.5",
              selectedCategory === null &&
                "bg-primary-foreground/20 text-primary-foreground border-transparent",
            )}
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
            variant={isSelected ? "default" : "outline"}
            size="sm"
            onClick={() => onSelectCategory(category.key)}
            className="shrink-0 rounded-full"
            data-testid={`category-filter-${category.key}`}
          >
            <category.Icon
              className={cn(
                "h-4 w-4",
                isSelected ? "text-primary-foreground" : category.classes.text,
              )}
            />
            {category.label}
            {count > 0 && (
              <Badge
                variant={isSelected ? "secondary" : "outline"}
                className={cn(
                  "ml-1 px-1.5",
                  isSelected &&
                    "bg-primary-foreground/20 text-primary-foreground border-transparent",
                )}
              >
                {count}
              </Badge>
            )}
          </Button>
        );
      })}
    </div>
  );
}
