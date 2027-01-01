"use client";

import type { PersonLookup } from "@flatsby/validators/expenses/formatting";
import type { DebtEntry } from "@flatsby/validators/expenses/types";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Card } from "@flatsby/ui/card";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import { formatCurrencyFromCents } from "@flatsby/validators/expenses/formatting";

import { SettleButton } from "./SettleButton";

interface OtherDebtsCardProps {
  debts: DebtEntry[];
  person: PersonLookup;
  onSettle: (debt: DebtEntry) => void;
}

export function OtherDebtsCard({
  debts,
  person,
  onSettle,
}: OtherDebtsCardProps) {
  const t = useTranslations("debts");
  const locale = useLocale();
  return (
    <Card className="divide-y px-4">
      {debts.map((debt) => {
        const from = person(debt.fromGroupMemberId);
        const to = person(debt.toGroupMemberId);
        return (
          <div
            key={`${debt.currency}-${debt.fromGroupMemberId}-${debt.toGroupMemberId}`}
            className="flex items-center gap-3 py-3"
            data-testid="debt-others-row"
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-sm font-medium">
              <UserAvatar {...from} size="xs" />
              {from.name}
              <ArrowRight className="text-muted-foreground size-4" />
              <UserAvatar {...to} size="xs" />
              {to.name}
            </div>
            <span className="font-semibold tabular-nums">
              {formatCurrencyFromCents({
                cents: debt.amountInCents,
                currency: debt.currency,
                locale,
              })}
            </span>
            <SettleButton
              variant="outline"
              size="sm"
              data-testid="debt-others-record"
              aria-label={t("settleUpPayment", {
                from: from.name,
                to: to.name,
              })}
              onClick={() => onSettle(debt)}
            >
              {t("settleUp")}
            </SettleButton>
          </div>
        );
      })}
    </Card>
  );
}
