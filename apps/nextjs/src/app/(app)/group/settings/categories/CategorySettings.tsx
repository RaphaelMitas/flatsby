"use client";

import type {
  CategoryKind,
  ResolvedCategory,
} from "@flatsby/validators/group-categories";
import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button, buttonVariants } from "@flatsby/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@flatsby/ui/tabs";
import {
  categoryKinds,
  MAX_VISIBLE_CUSTOM_CATEGORIES,
  newCustomCategoryKey,
} from "@flatsby/validators/group-categories";

import { useGroupContext } from "~/app/_components/context/group-context";
import { useCategories, useCategoryList } from "~/hooks/use-categories";
import { CategoryDialog } from "./CategoryDialog";
import { useSaveCategory } from "./useSaveCategory";

interface Draft {
  key: string;
  opened: number;
}

export function CategorySettings() {
  const t = useTranslations();
  const { currentGroup } = useGroupContext();
  const [kind, setKind] = useState<CategoryKind>("shopping");
  const [draft, setDraft] = useState<Draft | null>(null);
  const { categories, present } = useCategories(kind);
  const { data } = useQuery(useCategoryList());
  const save = useSaveCategory(currentGroup?.id ?? 0);

  if (!currentGroup) redirect("/group");

  const rows = data?.success ? data.data : [];
  const open = (key: string) =>
    setDraft((previous) => ({ key, opened: (previous?.opened ?? 0) + 1 }));
  const builtins = categories.filter(
    ({ builtin, hidden }) => builtin && !hidden,
  );
  const custom = categories.filter(
    ({ builtin, hidden }) => !builtin && !hidden,
  );
  const hidden = categories.filter((category) => category.hidden);
  const isFull = custom.length >= MAX_VISIBLE_CUSTOM_CATEGORIES;
  const editing = categories.find(({ key }) => key === draft?.key);

  const list = (items: ResolvedCategory[]) =>
    items.map((category) => {
      const { label, Icon, classes } = present(category);
      return (
        <button
          key={category.key}
          type="button"
          data-testid={`category-row-${category.key}`}
          onClick={() => open(category.key)}
          className="hover:bg-muted flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
        >
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full",
              classes.bg,
            )}
          >
            <Icon className={cn("size-4", classes.text)} />
          </span>
          <span
            className={cn(
              "line-clamp-1 flex-1 font-medium",
              category.hidden && "text-muted-foreground",
            )}
          >
            {label}
          </span>
          <ChevronRight className="text-muted-foreground size-4 shrink-0" />
        </button>
      );
    });

  return (
    <div className="mx-auto flex w-full max-w-prose flex-col gap-4 p-4 md:pt-16">
      <div className="flex items-center gap-2">
        <Link
          href="/group/settings"
          aria-label={t("common.back")}
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        >
          <ArrowLeft />
        </Link>
        <h1 className="flex-1 text-2xl font-extrabold tracking-tight">
          {t("categorySettings.title")}
        </h1>
      </div>

      <Tabs
        value={kind}
        onValueChange={(value) => {
          const picked = categoryKinds.find((candidate) => candidate === value);
          if (picked) setKind(picked);
        }}
      >
        <TabsList className="w-full">
          {categoryKinds.map((candidate) => (
            <TabsTrigger
              key={candidate}
              value={candidate}
              data-testid={`category-kind-${candidate}`}
            >
              {t(`categorySettings.kinds.${candidate}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Section>{list(builtins)}</Section>

      <SectionTitle>{t("categorySettings.yours")}</SectionTitle>
      {custom.length > 0 && <Section>{list(custom)}</Section>}
      <Button
        variant="outline"
        data-testid="category-add"
        disabled={isFull}
        onClick={() => open(newCustomCategoryKey())}
      >
        <Plus />
        {t("categorySettings.add")}
      </Button>
      {isFull && (
        <p className="text-muted-foreground text-sm">
          {t("categorySettings.errors.limitReached", {
            max: MAX_VISIBLE_CUSTOM_CATEGORIES,
          })}
        </p>
      )}

      {hidden.length > 0 && (
        <>
          <SectionTitle>{t("categorySettings.hiddenSection")}</SectionTitle>
          <Section>{list(hidden)}</Section>
        </>
      )}

      <p className="text-muted-foreground text-sm">
        {t("categorySettings.builtinHint")}
      </p>

      {draft && (
        <CategoryDialog
          key={draft.opened}
          groupId={currentGroup.id}
          kind={kind}
          categoryKey={draft.key}
          category={editing}
          row={rows.find((row) => row.kind === kind && row.key === draft.key)}
          onClose={() => setDraft(null)}
          onSave={(input) => {
            save.mutate(input);
            setDraft(null);
          }}
        />
      )}
    </div>
  );
}

function Section({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card divide-y overflow-hidden rounded-xl border">
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-muted-foreground px-1 pt-2 text-sm font-semibold">
      {children}
    </h2>
  );
}
