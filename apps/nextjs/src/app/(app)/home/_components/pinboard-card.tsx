"use client";

import { useTranslations } from "next-intl";

import { HomeRow } from "./home-card";

export function PinboardCard({ groupId }: { groupId: number }) {
  const t = useTranslations();

  return (
    <HomeRow groupId={groupId} href="/home/pinboard" card="pinboard">
      {t("pinboard.title")}
    </HomeRow>
  );
}
