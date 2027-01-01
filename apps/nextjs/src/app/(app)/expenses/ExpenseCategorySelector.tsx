"use client";

import type { ReactNode } from "react";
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
  children: ReactNode;
  instead?: ReactNode;
}

export function ExpenseCategorySelector({
  value,
  onChange,
  autoDetect,
  children,
  instead,
}: ExpenseCategorySelectorProps) {
  const t = useTranslations();
  const { ai, getExpense, expenseOptions } = useCategories("expense");
  const selected = getExpense(value);
  const options = expenseOptions(value);
  const items = autoDetect ? [ai, ...options] : options;

  return (
    <Sheet>
      <div className="focus-within:border-foreground flex items-center gap-3 border-b pb-2">
        <SheetTrigger
          aria-label={`${t("common.category")}: ${selected.label}`}
          className={cn(
            "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full",
            selected.classes.bg,
          )}
        >
          <selected.Icon className={cn("size-5", selected.classes.text)} />
        </SheetTrigger>
        <div className="min-w-0 flex-1">
          {children}
          {instead ?? (
            <SheetTrigger
              data-testid="expense-form-category"
              className="text-muted-foreground flex h-8 max-w-full cursor-pointer items-center gap-1 text-sm"
            >
              <span className="truncate">
                {t("common.category")}: {selected.label}
              </span>
              <ChevronDown className="size-3.5 shrink-0" />
            </SheetTrigger>
          )}
        </div>
      </div>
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
