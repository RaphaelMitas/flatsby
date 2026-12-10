import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button } from "@flatsby/ui/button";
import { ScrollArea } from "@flatsby/ui/scroll-area";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@flatsby/ui/sheet";

import { useCategories } from "~/hooks/use-categories";

interface CategorySelectorProps {
  value?: string;
  onChange?: (value: string) => void;
  iconButton?: boolean;
}

export function CategorySelector({
  iconButton = false,
  value,
  onChange,
}: CategorySelectorProps) {
  const t = useTranslations();
  const { ai, visible, present, get } = useCategories("shopping");
  const selected = value === undefined ? ai : get(value);
  const options = [ai, ...visible.map(present)];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          data-testid="category-selector-trigger"
          variant="outline"
          role="combobox"
          aria-expanded={false}
          className={cn(
            "flex items-center justify-between",
            iconButton && "h-10 w-10 justify-center",
          )}
        >
          <span className="flex items-center">
            <selected.Icon
              className={cn(
                "h-5 w-5",
                selected.classes.text,
                !iconButton && "mr-2",
              )}
            />
            {!iconButton && (
              <span className="text-foreground">{selected.label}</span>
            )}
          </span>
          {!iconButton && (
            <ChevronDown className="text-muted-foreground ml-2 h-5 w-5" />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[80vh]">
        <SheetHeader>
          <SheetTitle data-testid="category-selector-title">
            {t("common.selectCategory")}
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="mt-4 h-[calc(80vh-6rem)]">
          {options.map((category) => (
            <SheetClose asChild key={category.key} className="h-full">
              <Button
                data-testid={`category-selector-option-${category.key}`}
                variant="ghost"
                onClick={() => onChange?.(category.key)}
                className={cn(
                  "flex w-full items-center justify-start gap-4 px-4 py-3",
                  selected.key === category.key && "bg-muted",
                )}
              >
                <category.Icon
                  className={cn("h-6 w-6", category.classes.text)}
                />
                <div className="flex flex-col text-left">
                  <div className="font-medium">{category.label}</div>
                  {category.description && (
                    <div className="text-muted-foreground text-sm">
                      {category.description}
                    </div>
                  )}
                </div>
              </Button>
            </SheetClose>
          ))}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
