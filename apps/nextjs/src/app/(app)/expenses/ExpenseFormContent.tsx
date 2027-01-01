"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleExclamationPoint, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import { failureOf } from "@flatsby/api/resultMutation";
import { cn } from "@flatsby/ui";
import { Alert, AlertDescription, AlertTitle } from "@flatsby/ui/alert";
import { Button } from "@flatsby/ui/button";
import { Input } from "@flatsby/ui/input";
import { ownAmountTotal } from "@flatsby/validators/expenses/distribution";

import type { SentenceWord } from "./ExpenseSentence";
import type { ExpenseFormView, UseExpenseFormReturn } from "./useExpenseForm";
import { CurrencyInput } from "~/components/CurrencyInput";
import { CurrencySelect } from "~/components/CurrencySelect";
import { ConversionField } from "./ConversionField";
import { ExpenseCategorySelector } from "./ExpenseCategorySelector";
import { ExpenseSentence } from "./ExpenseSentence";
import { ReceiptScanButton, ReceiptScanFailed } from "./ReceiptScan";
import { SentenceChoices } from "./SentenceChoices";
import { SplitEditor } from "./SplitEditor";
import { UsualNames } from "./UsualNames";

interface ExpenseFormContentProps {
  formState: UseExpenseFormReturn;
}

export function ExpenseFormContent({ formState }: ExpenseFormContentProps) {
  const t = useTranslations();
  const router = useRouter();
  const {
    form,
    view,
    show,
    isEditMode,
    isSettlement,
    splitMethod,
    amountInCents,
    currency,
    split,
    names,
    description,
    changeDescription,
    subcategory,
    chooseCategory,
    isPending,
    isOutdated,
    reloadMutation,
    createExpenseMutation,
    updateExpenseMutation,
    onSubmit,
    conversion,
    receiptScan,
  } = formState;
  const scanFileInput = useRef<HTMLInputElement>(null);
  const scanned = receiptScan.justApplied
    ? "ring-primary/40 ring-2"
    : undefined;
  const [openWord, setOpenWord] = useState<SentenceWord | null>(null);
  const amountField = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const wordButton = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (openWord)
      result.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [openWord]);

  const openSplit = (next: ExpenseFormView) => {
    setOpenWord(null);
    show(next);
  };
  const tapWord = (word: SentenceWord, button: HTMLButtonElement) => {
    wordButton.current = button;
    const isUneven =
      splitMethod !== "equal" || ownAmountTotal(split.participants) > 0;
    if (word === "who" && isUneven) return openSplit("split");
    setOpenWord(openWord === word ? null : word);
  };
  const closeChoices = () => {
    setOpenWord(null);
    wordButton.current?.focus();
  };
  const failure =
    failureOf(createExpenseMutation, t("expenses.genericError")) ??
    failureOf(updateExpenseMutation, t("expenses.genericError"));

  return (
    <form
      onSubmit={
        view !== "details"
          ? (event) => event.preventDefault()
          : form.handleSubmit((values) => onSubmit(values))
      }
      onKeyDown={(event) => {
        if (event.key === "Escape" && openWord) closeChoices();
      }}
      className="space-y-3"
    >
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("-ml-2", view === "details" && "lg:hidden")}
          onClick={() => (view === "details" ? router.back() : show("details"))}
          aria-label={t("common.back")}
          data-testid={view === "details" ? "expense-form-back" : "split-back"}
        >
          <ArrowLeft />
        </Button>
        <h2 data-testid="expense-form-title" className="text-lg font-semibold">
          {view !== "details"
            ? t("expenses.splitTitle")
            : isSettlement
              ? t("expenses.settlement")
              : isEditMode
                ? t("expenses.editExpense")
                : t("expenses.addExpense")}
        </h2>
        {view === "details" && !isEditMode && (
          <div className="ml-auto">
            <ReceiptScanButton
              receiptScan={receiptScan}
              fileInput={scanFileInput}
            />
          </div>
        )}
      </div>

      {view !== "details" ? (
        <SplitEditor formState={formState} onDone={() => show("details")} />
      ) : (
        <>
          {!isEditMode && (
            <ReceiptScanFailed
              receiptScan={receiptScan}
              fileInput={scanFileInput}
            />
          )}

          <div className="flex items-baseline gap-2">
            <CurrencyInput
              ref={amountField}
              value={amountInCents}
              onChange={(cents) => form.setValue("amountInCents", cents)}
              autoFocus={!isEditMode && amountInCents === 0}
              enterKeyHint="next"
              onEnter={() => nameField.current?.focus()}
              className={cn(
                "field-sizing-content h-12 w-auto max-w-full min-w-8 border-0 bg-transparent px-0 text-5xl font-bold shadow-none focus-visible:ring-0 md:text-5xl dark:bg-transparent",
                scanned,
              )}
              aria-label={t("expenses.amount")}
              data-testid="expense-form-amount"
            />
            <CurrencySelect
              className="text-muted-foreground h-10 w-auto shrink-0 gap-1 border-0 px-1 text-2xl font-semibold shadow-none"
              data-testid="expense-form-currency"
              value={currency}
              onChange={(next) => form.setValue("currency", next)}
              showsSymbol
            />
          </div>

          <ConversionField currency={currency} conversion={conversion} />

          {!isSettlement && (
            <ExpenseCategorySelector
              value={subcategory}
              autoDetect={!isEditMode}
              onChange={chooseCategory}
              instead={
                names.length > 0 ? (
                  <UsualNames
                    formState={formState}
                    onTapped={() => {
                      setOpenWord(null);
                      nameField.current?.focus();
                    }}
                  />
                ) : undefined
              }
            >
              <Input
                ref={nameField}
                value={description}
                onChange={(event) => changeDescription(event.target.value)}
                placeholder={t("expenses.descriptionPlaceholder")}
                aria-label={t("expenses.description")}
                data-testid="expense-form-description"
                autoComplete="off"
                maxLength={512}
                className={cn(
                  "h-8 scroll-mb-60 border-0 bg-transparent px-0 text-xl shadow-none focus-visible:ring-0 md:text-xl dark:bg-transparent",
                  scanned,
                )}
              />
            </ExpenseCategorySelector>
          )}

          <div ref={result} className="scroll-mb-2 space-y-3">
            <ExpenseSentence
              formState={formState}
              openWord={openWord}
              onWord={tapWord}
            />

            {openWord && (
              <SentenceChoices
                word={openWord}
                formState={formState}
                onChosen={() => {
                  closeChoices();
                  if (!description) nameField.current?.focus();
                }}
                onSplit={openSplit}
                onNeedsAmount={() => {
                  setOpenWord(null);
                  amountField.current?.focus();
                }}
              />
            )}

            {failure && (
              <Alert variant="destructive">
                <CircleExclamationPoint className="h-4 w-4" />
                <AlertTitle>{t("common.error")}</AlertTitle>
                <AlertDescription>{failure}</AlertDescription>
              </Alert>
            )}

            {isOutdated ? (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={reloadMutation.isPending}
                onClick={() => reloadMutation.mutate()}
                data-testid="expense-form-reload"
              >
                {reloadMutation.isPending && (
                  <LoaderCircle className="animate-spin" />
                )}
                {t("common.reload")}
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={
                  isPending ||
                  amountInCents <= 0 ||
                  conversion.isMissingConverted ||
                  !split.validation.isValid
                }
                size="lg"
                className="w-full"
                data-testid="expense-form-submit"
              >
                {isPending ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    {isEditMode ? t("common.updating") : t("common.creating")}
                  </>
                ) : isSettlement ? (
                  t("common.save")
                ) : isEditMode ? (
                  t("expenses.updateExpense")
                ) : (
                  t("expenses.createExpense")
                )}
              </Button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
