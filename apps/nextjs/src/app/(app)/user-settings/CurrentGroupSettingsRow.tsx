"use client";

import { useTranslations } from "next-intl";

import { UserAvatar } from "@flatsby/ui/user-avatar";

import { useGroupContext } from "~/app/_components/context/group-context";
import { SettingsLinkRow } from "~/app/_components/SettingsLinkRow";

export function CurrentGroupSettingsRow() {
  const t = useTranslations();
  const { currentGroup } = useGroupContext();

  if (!currentGroup) {
    return null;
  }

  return (
    <section className="grid gap-2">
      <h2 className="text-muted-foreground px-1 text-sm">
        {t("settings.groupSettingsHint")}
      </h2>
      <SettingsLinkRow
        href="/group/settings"
        testId="settings-group-row"
        leading={
          <UserAvatar
            name={currentGroup.name}
            image={currentGroup.profilePicture}
            size="lg"
          />
        }
        title={currentGroup.name}
        subtitle={t("group.memberCount", { count: currentGroup.memberCount })}
      />
    </section>
  );
}
