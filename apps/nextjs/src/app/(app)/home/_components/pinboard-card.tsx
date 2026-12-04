"use client";

import { Pin } from "lucide-react";
import { useTranslations } from "next-intl";

import { HomeRow, useHomeCardOpened } from "./home-card";

export function PinboardCard({ groupId }: { groupId: number }) {
  const t = useTranslations();
  const opened = useHomeCardOpened(groupId);

  return (
    <HomeRow
      href="/home/pinboard"
      testId="home-card-pinboard"
      icon={Pin}
      onOpen={() => opened("pinboard")}
    >
      {t("pinboard.title")}
    </HomeRow>
  );
}
