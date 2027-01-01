"use client";

import type { ComponentType, ReactNode } from "react";
import { Check, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button } from "@flatsby/ui/button";
import { Calendar } from "@flatsby/ui/calendar";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import { memberPerson } from "@flatsby/validators/expenses/formatting";

import type { SentenceWord } from "./ExpenseSentence";
import type { ExpenseFormView, UseExpenseFormReturn } from "./useExpenseForm";
import { SplitMemberRow, useSplitEditor } from "./SplitEditor";

function ChoiceRow({
  onClick,
  testId,
  isChosen,
  children,
}: {
  onClick: () => void;
  testId: string;
  isChosen?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-12 w-full justify-start gap-3 rounded-none px-3 font-medium"
      onClick={onClick}
      aria-pressed={isChosen}
      data-testid={testId}
    >
      {children}
    </Button>
  );
}

function PayerChoices({ formState, onChosen }: SentenceChoicesProps) {
  const { form, people, payerId } = formState;
  return people.home.map((member) => (
    <ChoiceRow
      key={member.id}
      isChosen={member.id === payerId}
      testId={`expense-payer-${member.id}`}
      onClick={() => {
        form.setValue("paidByGroupMemberId", member.id);
        onChosen();
      }}
    >
      <UserAvatar {...memberPerson(member)} />
      <span className="min-w-0 flex-1 truncate text-left">
        {member.user.name}
      </span>
      {member.id === payerId && <Check />}
    </ChoiceRow>
  ));
}

function WhoChoices({
  formState,
  onSplit,
  onNeedsAmount,
}: SentenceChoicesProps) {
  const t = useTranslations();
  const { allMembers, amountInCents } = formState;
  const { rows, toggleMember } = useSplitEditor(formState);
  return (
    <>
      {allMembers.map((member) => {
        const row = rows.get(member.id);
        return (
          <SplitMemberRow
            key={member.id}
            member={member}
            row={row}
            isTicked={!!row}
            onToggle={() => toggleMember(member.id)}
          />
        );
      })}
      {amountInCents > 0 ? (
        <>
          <ChoiceRow
            testId="expense-form-own-things"
            onClick={() => onSplit("ownThings")}
          >
            <span className="flex-1 text-left">
              {t("expenses.splitOffItems")}
            </span>
            <ChevronRight />
          </ChoiceRow>
          <ChoiceRow
            testId="expense-form-uneven"
            onClick={() => onSplit("uneven")}
          >
            <span className="flex-1 text-left">
              {t("expenses.splitUnevenly")}
            </span>
            <ChevronRight />
          </ChoiceRow>
        </>
      ) : (
        <ChoiceRow testId="expense-form-amount-first" onClick={onNeedsAmount}>
          {t("expenses.splitNeedsAmount")}
        </ChoiceRow>
      )}
    </>
  );
}

interface SentenceChoicesProps {
  formState: UseExpenseFormReturn;
  onChosen: () => void;
  onSplit: (view: ExpenseFormView) => void;
  onNeedsAmount: () => void;
}

function DateChoices({ formState, onChosen }: SentenceChoicesProps) {
  const { form, expenseDate } = formState;
  return (
    <Calendar
      mode="single"
      data-flat="true"
      className="w-full p-0"
      classNames={{
        month: "flex w-full flex-col gap-2",
        week: "mt-0.5 flex w-full",
        today:
          "bg-accent text-accent-foreground rounded-md data-[selected=true]:bg-transparent",
      }}
      defaultMonth={expenseDate}
      selected={expenseDate}
      onSelect={(date) => {
        if (date) form.setValue("expenseDate", date);
        onChosen();
      }}
    />
  );
}

const CHOICES = {
  payer: PayerChoices,
  date: DateChoices,
  who: WhoChoices,
} satisfies Record<SentenceWord, ComponentType<SentenceChoicesProps>>;

export function SentenceChoices({
  word,
  ...props
}: SentenceChoicesProps & { word: SentenceWord }) {
  const Choices = CHOICES[word];
  return (
    <div
      className={cn(word !== "date" && "divide-y border-y")}
      data-testid="expense-form-choices"
    >
      <Choices {...props} />
    </div>
  );
}
