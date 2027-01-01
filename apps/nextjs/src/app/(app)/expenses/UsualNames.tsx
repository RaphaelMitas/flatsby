"use client";

import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { usualSplitText } from "@flatsby/validators/expenses/sentence";
import { startsWithName } from "@flatsby/validators/expenses/usual-names";

import type { UseExpenseFormReturn } from "./useExpenseForm";
import { useCategories } from "~/hooks/use-categories";

export function UsualNames({
  formState: { names, tapName, description, people },
  onTapped,
}: {
  formState: UseExpenseFormReturn;
  onTapped: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { getExpense } = useCategories("expense");

  return (
    <div
      className="flex h-8 flex-wrap gap-x-4 overflow-hidden"
      onMouseDown={(event) => event.preventDefault()}
      data-testid="expense-form-names"
    >
      {names.map((usual) => {
        const { Icon, classes } = getExpense(usual.subcategory);
        const how =
          usual.split &&
          usualSplitText(
            {
              method: usual.split.splitMethod,
              participants: usual.split.splits,
            },
            { people, t, locale },
          );
        return (
          <button
            key={usual.name}
            type="button"
            onClick={() => {
              tapName(usual);
              onTapped();
            }}
            className="flex h-8 max-w-full cursor-pointer items-center gap-1.5 text-sm"
          >
            {how && startsWithName(description, usual.name) ? (
              <span className="underline underline-offset-4">
                {t("expenses.sentence.splitAgain", { how })}
              </span>
            ) : (
              <>
                {usual.subcategory && (
                  <Icon className={cn("size-4 shrink-0", classes.text)} />
                )}
                <span className="truncate">{usual.name}</span>
                {how && (
                  <span className="text-muted-foreground shrink-0">{how}</span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
