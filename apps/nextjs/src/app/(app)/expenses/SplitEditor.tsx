"use client";

import type { EditableSplitMethod } from "@flatsby/validators/expenses/split-editing";
import type { ComponentProps } from "react";
import { useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button } from "@flatsby/ui/button";
import { Checkbox } from "@flatsby/ui/checkbox";
import { Input } from "@flatsby/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@flatsby/ui/tabs";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import { sharesRest } from "@flatsby/validators/expenses/distribution";
import { memberPerson } from "@flatsby/validators/expenses/formatting";
import { shortNames } from "@flatsby/validators/expenses/sentence";
import {
  editableSplitMethod,
  splitEditor,
} from "@flatsby/validators/expenses/split-editing";

import type { UseExpenseFormReturn } from "./useExpenseForm";
import { CurrencyInput } from "~/components/CurrencyInput";

const SPLIT_METHODS = [
  "equal",
  "percentage",
  "shares",
  "custom",
] as const satisfies readonly EditableSplitMethod[];

const TONE_TEXT = {
  default: undefined,
  destructive: "text-destructive",
  success: "text-success",
} as const;

const TONE_BAR = {
  default: "bg-primary",
  destructive: "bg-destructive",
  success: "bg-success",
} as const;

export function useSplitEditor({
  splitEditing: { method, splits },
  chooseSplit,
  chooseMethod,
  equalSplits,
  amountInCents,
  currency,
  conversion,
}: UseExpenseFormReturn) {
  const locale = useLocale();
  return splitEditor({
    splits,
    equalSplits,
    getSplits: () => splits,
    setSplits: chooseSplit,
    method,
    onMethodChange: chooseMethod,
    totalAmountCents: amountInCents,
    currency,
    locale,
    conversion: conversion.fields,
  });
}

type SplitRow = NonNullable<
  ReturnType<ReturnType<typeof useSplitEditor>["rows"]["get"]>
>;

export function SplitMemberRow({
  member,
  row,
  isTicked,
  onToggle,
  hasInput,
  hasOwnInput,
}: {
  member: UseExpenseFormReturn["allMembers"][number];
  row: SplitRow | undefined;
  isTicked: boolean;
  onToggle: () => void;
  hasInput?: boolean;
  hasOwnInput?: boolean;
}) {
  const t = useTranslations();
  const { name } = member.user;
  return (
    <label
      htmlFor={`split-member-${member.id}`}
      className={cn(
        "hover:bg-muted/50 active:bg-muted flex min-w-0 flex-1 cursor-pointer items-center gap-3 self-stretch py-2 pl-3",
        !hasInput && "pr-3",
        (hasOwnInput || row?.converted) && "min-h-12 py-1.5",
      )}
    >
      <Checkbox
        id={`split-member-${member.id}`}
        checked={isTicked}
        onCheckedChange={onToggle}
        aria-label={t("expenses.includeInSplit", { name })}
      />
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3",
          !row && "opacity-50",
        )}
      >
        <UserAvatar {...memberPerson(member)} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{name}</div>
          {(!!row?.detail || (row && hasOwnInput)) && (
            <div
              className={cn(
                "text-xs",
                hasOwnInput ? "font-medium" : "text-muted-foreground",
              )}
            >
              {row.detail ?? row.amount}
              {hasOwnInput && row.converted && (
                <span className="max-sm:hidden">{` · ${row.converted}`}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {row && !hasInput && (
        <div className="text-right">
          <div className="text-sm font-semibold">{row.amount}</div>
          {row.converted && (
            <div className="text-muted-foreground text-xs">{row.converted}</div>
          )}
        </div>
      )}
    </label>
  );
}

function OwnAmountInput(props: ComponentProps<typeof CurrencyInput>) {
  const t = useTranslations("expenses");
  const field = useRef<HTMLInputElement>(null);
  const addAmount = () => {
    field.current?.focus();
    field.current?.select();
    document.execCommand("insertText", false, "+");
  };
  return (
    <div className="relative w-36 sm:w-56">
      <CurrencyInput
        {...props}
        ref={field}
        className="pr-9 text-right text-ellipsis placeholder:text-sm"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        tabIndex={-1}
        className="absolute inset-y-0 right-0.5 my-auto"
        disabled={props.value === 0}
        aria-label={t("addAmount")}
        onMouseDown={(event) => event.preventDefault()}
        onClick={addAmount}
      >
        <Plus />
      </Button>
    </div>
  );
}

interface SplitEditorProps {
  formState: UseExpenseFormReturn;
  onDone: () => void;
}

export function SplitEditor({ formState, onDone }: SplitEditorProps) {
  const t = useTranslations();
  const { view, splitEditing, allMembers, amountInCents, people } = formState;
  const { method } = splitEditing;
  const {
    validation,
    isTyped,
    progress,
    status,
    canSplitRest,
    rows,
    changeMethod,
    toggleMember,
    splitRest,
    setPercentage,
    setShares,
    setAmount,
    setOwnAmount,
  } = useSplitEditor(formState);

  const hasOwnInput = method === "equal";

  return (
    <div className="space-y-4">
      <Tabs
        value={method}
        onValueChange={(value) => changeMethod(editableSplitMethod(value))}
      >
        <TabsList className="w-full">
          {SPLIT_METHODS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              data-testid={`split-method-${value}`}
            >
              {t(`expenses.splitMethods.${value}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div
        className="divide-y overflow-hidden rounded-lg border"
        data-testid="split-details-card"
      >
        {allMembers.map((member, index) => {
          const row = rows.get(member.id);
          const name = member.user.name;
          const shares = row?.split.shares ?? 0;
          const isTicked =
            !!row && (method !== "equal" || sharesRest(row.split));
          const hasInput = hasOwnInput || !!row;

          return (
            <div
              key={member.id}
              className={cn(
                "flex items-center",
                hasInput && "gap-3 pr-3",
                hasInput && !hasOwnInput && "min-h-13",
              )}
            >
              <SplitMemberRow
                member={member}
                row={row}
                isTicked={isTicked}
                onToggle={() => toggleMember(member.id)}
                hasInput={hasInput}
                hasOwnInput={hasOwnInput}
              />

              {hasOwnInput && (
                <OwnAmountInput
                  value={row?.split.ownAmountInCents ?? 0}
                  onChange={(cents) => setOwnAmount(member.id, cents)}
                  placeholder={
                    member.id === people.meId
                      ? t("expenses.ownForYou")
                      : t("expenses.ownFor", {
                          name: shortNames(people)(member.id),
                        })
                  }
                  autoFocus={index === 0 && view === "ownThings"}
                  aria-label={t("expenses.ownFor", { name })}
                  data-testid={`split-member-own-${member.id}`}
                />
              )}

              {row && method === "custom" && (
                <CurrencyInput
                  value={row.split.amountInCents}
                  onChange={(cents) => setAmount(member.id, cents)}
                  placeholder={row.placeholder}
                  autoFocus={index === 0 && view === "uneven"}
                  max={amountInCents}
                  className="w-28 text-right"
                  aria-label={t("expenses.amountFor", { name })}
                  data-testid={`split-member-amount-${member.id}`}
                />
              )}

              {row && method === "percentage" && (
                <div className="flex items-center gap-2">
                  <CurrencyInput
                    value={row.split.percentage ?? 0}
                    onChange={(basisPoints) =>
                      setPercentage(member.id, basisPoints)
                    }
                    placeholder={row.placeholder}
                    autoFocus={index === 0 && view === "uneven"}
                    max={10000}
                    className="w-24 text-right"
                    aria-label={t("expenses.percentageFor", { name })}
                    data-testid={`split-member-amount-${member.id}`}
                  />
                  <span className="text-muted-foreground text-sm">%</span>
                </div>
              )}

              {row && method === "shares" && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setShares(member.id, shares - 1)}
                    disabled={shares <= 1}
                    aria-label={t("expenses.fewerSharesFor", { name })}
                    data-testid={`split-member-shares-decrement-${member.id}`}
                  >
                    <Minus />
                  </Button>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    autoFocus={index === 0 && view === "uneven"}
                    value={shares === 0 ? "" : shares}
                    onChange={(e) =>
                      setShares(
                        member.id,
                        Number.parseInt(e.target.value, 10) || 0,
                      )
                    }
                    className="w-16 text-center"
                    aria-label={t("expenses.sharesFor", { name })}
                    data-testid={`split-member-shares-${member.id}`}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setShares(member.id, shares + 1)}
                    aria-label={t("expenses.moreSharesFor", { name })}
                    data-testid={`split-member-shares-increment-${member.id}`}
                  >
                    <Plus />
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-background sticky bottom-0 space-y-3 border-t py-4">
        <div className="flex min-h-10 items-center justify-between gap-2 text-sm">
          <p data-testid="split-status">
            <span className={cn("font-semibold", TONE_TEXT[status.tone])}>
              {t(status.primary.key, status.primary.values)}
            </span>
            {status.secondary && (
              <span className="text-muted-foreground">
                {` ${t(status.secondary.key, status.secondary.values)}`}
              </span>
            )}
          </p>
          {canSplitRest && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={splitRest}
              data-testid="split-rest"
            >
              {t("expenses.splitRest")}
            </Button>
          )}
        </div>
        {isTyped && (
          <div className="bg-muted h-1 overflow-hidden rounded-full">
            <div
              className={cn(
                "h-1 rounded-full transition-all",
                TONE_BAR[status.tone],
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        <Button
          type="button"
          className="w-full"
          onClick={onDone}
          disabled={!validation.isValid}
          data-testid="split-done"
        >
          {t("common.done")}
        </Button>
      </div>
    </div>
  );
}
