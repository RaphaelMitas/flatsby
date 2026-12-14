"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Card } from "@flatsby/ui/card";
import { UserAvatar } from "@flatsby/ui/user-avatar";

import { useGroupContext } from "~/app/_components/context/group-context";

export function CurrentGroupSettingsRow() {
  const t = useTranslations();
  const { currentGroup, groups } = useGroupContext();

  if (!currentGroup) {
    return null;
  }

  const current = groups.find(({ id }) => id === currentGroup.id);

  return (
    <section className="grid gap-2">
      <h2 className="text-muted-foreground px-1 text-sm">
        {t("settings.groupSettingsHint")}
      </h2>
      <Card>
        <Link
          href="/group/settings"
          data-testid="settings-group-row"
          className="hover:bg-muted/50 flex items-center gap-3 rounded-xl p-6 transition-colors"
        >
          <UserAvatar
            name={currentGroup.name}
            image={currentGroup.profilePicture}
            size="lg"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-semibold">{currentGroup.name}</span>
            {current && (
              <span className="text-muted-foreground text-sm">
                {t("group.memberCount", { count: current.memberCount })}
              </span>
            )}
          </span>
          <span className="text-muted-foreground hidden text-sm sm:inline">
            {t("navigation.groupSettings")}
          </span>
          <ChevronRight className="text-muted-foreground size-4" />
        </Link>
      </Card>
    </section>
  );
}
