"use client";

import { redirect } from "next/navigation";
import { Tags } from "lucide-react";
import { useTranslations } from "next-intl";

import { useGroupContext } from "~/app/_components/context/group-context";
import { SettingsLinkRow } from "~/app/_components/SettingsLinkRow";
import DangerZone from "./DangerZone";
import ExpenseSettings from "./ExpenseSettings";
import GroupDetails from "./GroupDetails";
import ImportExpenses from "./ImportExpenses";
import ManageMembers from "./ManageMembers";

export function GroupSettingsContent() {
  const t = useTranslations();
  const { currentGroup } = useGroupContext();

  if (!currentGroup) {
    redirect("/group");
  }

  const groupId = currentGroup.id;

  return (
    <div className="flex h-full flex-col p-4 md:pt-16">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-2 lg:grid-cols-[1fr]">
        <div className="mx-auto grid w-full max-w-6xl gap-2">
          <h1
            className="text-center text-3xl font-semibold"
            data-testid="group-settings-title"
          >
            {t("navigation.groupSettings")}
          </h1>
        </div>
        <div className="grid gap-6"></div>
        <GroupDetails groupId={groupId} />
        <ManageMembers groupId={groupId} />
        <ExpenseSettings groupId={groupId} />
        <SettingsLinkRow
          href="/group/settings/categories"
          testId="category-settings-row"
          leading={
            <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-full">
              <Tags className="size-4" />
            </span>
          }
          title={t("categorySettings.settingsRow")}
        />
        <ImportExpenses groupId={groupId} groupName={currentGroup.name} />
        <DangerZone groupId={groupId} />
      </div>
    </div>
  );
}
