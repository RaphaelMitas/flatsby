"use client";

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

interface ExpenseCategorySelectorProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  autoDetect: boolean;
}

export function ExpenseCategorySelector({
  value,
  onChange,
  autoDetect,
}: ExpenseCategorySelectorProps) {
  const t = useTranslations();
  const { ai, getExpense, expenseOptions } = useCategories("expense");
  const selected = value === undefined ? ai : getExpense(value);
  const options = expenseOptions(value);
  const items = autoDetect ? [ai, ...options] : options;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          data-testid="expense-form-category"
          className="flex w-full items-center justify-between"
        >
          <span className="flex items-center">
            <selected.Icon
              className={cn("mr-2 h-5 w-5", selected.classes.text)}
            />
            <span className="text-foreground">{selected.label}</span>
          </span>
          <ChevronDown className="text-muted-foreground ml-2 h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[80vh]">
        <SheetHeader>
          <SheetTitle>{t("common.selectCategory")}</SheetTitle>
        </SheetHeader>
        <ScrollArea className="mt-4 h-[calc(80vh-6rem)]">
          {items.map((item) => (
            <SheetClose asChild key={item.key} className="h-full">
              <Button
                variant="ghost"
                onClick={() =>
                  onChange(item.key === ai.key ? undefined : item.key)
                }
                data-testid={`expense-category-option-${item.key}`}
                className={cn(
                  "flex w-full items-center justify-start gap-4 px-4 py-3",
                  selected.key === item.key && "bg-muted",
                )}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    item.classes.bg,
                  )}
                >
                  <item.Icon className={cn("h-5 w-5", item.classes.text)} />
                </div>
                <div className="flex flex-col text-left">
                  <div className="font-medium">{item.label}</div>
                  {item.description && (
                    <div className="text-muted-foreground text-sm">
                      {item.description}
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
