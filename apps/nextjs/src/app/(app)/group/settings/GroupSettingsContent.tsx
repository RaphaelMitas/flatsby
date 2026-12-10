"use client";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Tags } from "lucide-react";
import { useTranslations } from "next-intl";

import { Card } from "@flatsby/ui/card";

import { useGroupContext } from "~/app/_components/context/group-context";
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
        <Card>
          <Link
            href="/group/settings/categories"
            data-testid="category-settings-row"
            className="hover:bg-muted/50 flex items-center gap-3 rounded-xl p-6 transition-colors"
          >
            <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-full">
              <Tags className="size-4" />
            </span>
            <span className="flex-1 font-semibold">
              {t("categorySettings.settingsRow")}
            </span>
            <ChevronRight className="text-muted-foreground size-4" />
          </Link>
        </Card>
        <ImportExpenses groupId={groupId} groupName={currentGroup.name} />
        <DangerZone groupId={groupId} />
      </div>
    </div>
  );
}
