"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { ownAmountTotal } from "@flatsby/validators/expenses/distribution";
import {
  expenseSentence,
  owedText,
  settlementSentence,
} from "@flatsby/validators/expenses/sentence";

import type { UseExpenseFormReturn } from "./useExpenseForm";

export type SentenceWord = "payer" | "date" | "who";

const SENTENCE_CLASS = "text-muted-foreground text-xl leading-9 wrap-anywhere";

const TEST_IDS = {
  payer: "expense-form-paid-by",
  date: "expense-form-date",
  who: "expense-form-split",
} satisfies Record<SentenceWord, string>;

interface ExpenseSentenceProps {
  formState: UseExpenseFormReturn;
  openWord: SentenceWord | null;
  onWord: (word: SentenceWord, button: HTMLButtonElement) => void;
}

export function ExpenseSentence({
  formState,
  openWord,
  onWord,
}: ExpenseSentenceProps) {
  const t = useTranslations();
  const locale = useLocale();
  const {
    isSettlement,
    people,
    allMembers,
    payerId,
    expenseDate,
    splitMethod,
    split,
    amountInCents,
    currency,
    conversion,
  } = formState;

  const word = (name: SentenceWord, chunks: ReactNode) => (
    <button
      type="button"
      onClick={(event) => {
        event.currentTarget.focus();
        onWord(name, event.currentTarget);
      }}
      aria-expanded={openWord === name}
      data-testid={TEST_IDS[name]}
      className={cn(
        "text-foreground hover:decoration-foreground focus-visible:ring-ring/50 -mx-1.5 cursor-pointer rounded-sm px-1.5 text-left font-medium underline decoration-2 underline-offset-8 outline-none focus-visible:ring-3",
        openWord === name
          ? "decoration-foreground"
          : "decoration-muted-foreground/50",
      )}
    >
      {chunks}
    </button>
  );

  if (isSettlement) {
    return (
      <p className={SENTENCE_CLASS} data-testid="expense-form-sentence">
        {t.rich("expenses.sentence.settlement", {
          ...settlementSentence({
            people,
            payerId,
            recipientId: split.splits[0]?.groupMemberId,
            date: expenseDate,
            amountInCents,
            currency,
            t,
            locale,
          }),
          dateWord: (chunks) => word("date", chunks),
        })}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <p className={SENTENCE_CLASS} data-testid="expense-form-sentence">
        {t.rich("expenses.sentence.text", {
          ...expenseSentence({
            people,
            payerId,
            date: expenseDate,
            method: splitMethod,
            split,
            currency,
            t,
            locale,
          }),
          payerWord: (chunks) => word("payer", chunks),
          dateWord: (chunks) => word("date", chunks),
          whoWord: (chunks) =>
            allMembers.length > 1 ? word("who", chunks) : chunks,
          paid: (chunks) => <span className="block">{chunks}</span>,
          for: (chunks) => <span className="block">{chunks}</span>,
        })}
      </p>
      <p
        aria-live="polite"
        className={cn(
          "leading-7 font-semibold text-balance wrap-anywhere",
          allMembers.length > 2 ? "min-h-14" : "min-h-7",
          split.problem ? "text-destructive text-base" : "text-lg/7",
        )}
        data-testid={
          split.problem ? "expense-form-split-problem" : "expense-form-owed"
        }
      >
        {amountInCents > 0 &&
          !conversion.isMissingConverted &&
          (split.problem
            ? t(split.problem.key, split.problem.values)
            : allMembers.length > 1 &&
              owedText({
                people,
                payerId,
                expense: {
                  amountInCents,
                  currency,
                  ...conversion.fields,
                  expenseSplits: split.participants,
                },
                hasOwnThings: ownAmountTotal(split.participants) > 0,
                t,
                locale,
              }))}
      </p>
    </div>
  );
}
