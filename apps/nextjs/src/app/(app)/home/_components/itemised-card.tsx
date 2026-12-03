"use client";

import { ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";

import { useItemised } from "../itemised/useItemised";
import { HomeRow, useHomeCardOpened } from "./home-card";

export function ItemisedCard({ groupId }: { groupId: number }) {
  const t = useTranslations();
  const opened = useHomeCardOpened(groupId);
  const { itemised, slides } = useItemised(groupId);

  if (!itemised || !slides) return null;

  return (
    <HomeRow
      href="/home/itemised"
      testId="home-card-itemised"
      icon={ReceiptText}
      onOpen={() => opened("itemised")}
      className="animate-in fade-in duration-300"
    >
      {t("itemised.card", { year: String(itemised.year) })}
    </HomeRow>
  );
}
