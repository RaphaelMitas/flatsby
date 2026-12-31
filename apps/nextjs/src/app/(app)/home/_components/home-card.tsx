"use client";

import type { HomeCardName, Pace } from "@flatsby/validators/home";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Card } from "@flatsby/ui/card";
import {
  hasPreviousToDate,
  paceLabels,
  paceSummary,
  reachesWholeMonth,
} from "@flatsby/validators/home";

import { savesNothing } from "~/hooks/use-is-saving";
import { useTRPC } from "~/trpc/react";

export function useHomeCardOpened(groupId: number) {
  const trpc = useTRPC();
  const { mutate } = useMutation(
    trpc.stats.homeCardOpened.mutationOptions({ meta: savesNothing }),
  );
  return (card: HomeCardName) => mutate({ groupId, card });
}

export function HomeRow({
  groupId,
  href,
  card,
  children,
}: {
  groupId: number;
  href: string;
  card: HomeCardName;
  children: React.ReactNode;
}) {
  const opened = useHomeCardOpened(groupId);

  return (
    <Link
      href={href}
      data-testid={`home-card-${card}`}
      onClick={() => opened(card)}
      className="text-muted-foreground hover:text-foreground flex items-center justify-between border-t px-1 py-4 font-medium transition-colors"
    >
      {children}
      <ChevronRight className="size-5" />
    </Link>
  );
}

export function TitledCard({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col rounded-3xl p-4 shadow-none">
      <div className="text-muted-foreground flex items-center justify-between text-sm font-semibold">
        {title}
        {aside}
      </div>
      {children}
    </Card>
  );
}

export const bold = (chunks: React.ReactNode) => (
  <b className="text-foreground font-semibold">{chunks}</b>
);

export function Headline({ value, unit }: { value: number; unit: string }) {
  return (
    <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums">
      {value}
      <span className="text-muted-foreground ml-1 text-base font-medium tracking-normal">
        {unit}
      </span>
    </p>
  );
}

export function PaceComparison({
  pace,
  today,
  format,
}: {
  pace: Pace;
  today: string;
  format: (value: number) => string;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { difference, direction } = paceSummary(pace);

  if (!hasPreviousToDate(pace)) return null;

  return t.rich(
    reachesWholeMonth(pace)
      ? `statistics.wholeMonth.${direction}`
      : `home.pace.${direction}`,
    {
      amount: format(Math.abs(difference)),
      month: paceLabels(today, locale).previousMonth,
      b: bold,
    },
  );
}
