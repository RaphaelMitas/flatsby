"use client";

import { ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";

import { itemisedOnHome } from "@flatsby/validators/itemised";

import { useToday } from "~/app/_components/local-clock";
import { useItemised } from "../itemised/useItemised";
import { HomeRow, useHomeCardOpened } from "./home-card";

export function ItemisedCard({ groupId }: { groupId: number }) {
  const t = useTranslations();
  const opened = useHomeCardOpened(groupId);
  const today = useToday();
  const { itemised } = useItemised(groupId);

  if (!itemised || !today || !itemisedOnHome(itemised, today)) return null;

  return (
    <HomeRow
      href="/home/itemised"
      testId="home-card-itemised"
      icon={ReceiptText}
      onOpen={() => opened("itemised")}
      className="animate-in fade-in duration-300"
    >
      {t("itemised.card", { year: itemised.year })}
    </HomeRow>
  );
}
