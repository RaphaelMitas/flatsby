"use client";

import type { CategoryPresentation } from "@flatsby/ui/categories/category-presentation";
import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  CategoryKind,
  ResolvedCategory,
  SaveCategoryInput,
} from "@flatsby/validators/group-categories";
import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ChevronRight, EyeOff, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button, buttonVariants } from "@flatsby/ui/button";
import { categoryClasses } from "@flatsby/ui/categories/category-presentation";
import { Tabs, TabsList, TabsTrigger } from "@flatsby/ui/tabs";
import {
  categoryKinds,
  editCategoryInput,
  holdsSubcategories,
  isCustomCategoryLimitReached,
  newCategoryInput,
  newSubcategoryInput,
  SUBCATEGORY_KIND,
  visibleCustomLimit,
} from "@flatsby/validators/group-categories";

import { useGroupContext } from "~/app/_components/context/group-context";
import { useCategories } from "~/hooks/use-categories";
import { CategoryDialog } from "./CategoryDialog";
import { useSaveCategory } from "./useSaveCategory";

interface Draft {
  defaults: SaveCategoryInput;
  category?: ResolvedCategory;
  groupColor?: CategoryColorKey;
}

export function CategorySettings() {
  const t = useTranslations();
  const { currentGroup } = useGroupContext();
  const [kind, setKind] = useState<CategoryKind>("shopping");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const { categories, present, subcategoriesOf } = useCategories(kind);
  const save = useSaveCategory(currentGroup?.id ?? 0);

  if (!currentGroup) redirect("/group");

  const builtins = categories.filter(
    ({ builtin, hidden }) => builtin && !hidden,
  );
  const custom = categories.filter(
    ({ builtin, hidden }) => !builtin && !hidden,
  );
  const hidden = categories.filter((category) => category.hidden);
  const isFull = isCustomCategoryLimitReached(kind, categories);

  const edit = (category: ResolvedCategory) =>
    setDraft({
      defaults: editCategoryInput(currentGroup.id, category),
      category,
    });

  const toggle = (group: string) =>
    setOpenGroups((open) =>
      open.includes(group)
        ? open.filter((key) => key !== group)
        : [...open, group],
    );

  const groupWithSubcategories = (group: ResolvedCategory) => {
    const subcategories = subcategoriesOf(group.key);
    const isOpen = openGroups.includes(group.key);
    const isGroupFull = isCustomCategoryLimitReached(
      SUBCATEGORY_KIND,
      subcategories,
    );
    return (
      <div key={group.key} className="divide-y">
        <CategoryRow
          look={present(group)}
          testId={`category-row-${group.key}`}
          expanded={isOpen}
          hint={t("categorySettings.subcategories.count", {
            count: subcategories.filter(({ hidden }) => !hidden).length,
          })}
          onClick={() => toggle(group.key)}
          action={
            <Button
              variant="ghost"
              size="icon-sm"
              className="mr-3"
              aria-label={t("categorySettings.editTitle")}
              data-testid={`category-edit-${group.key}`}
              onClick={() => edit(group)}
            >
              <Pencil />
            </Button>
          }
        />
        {isOpen && (
          <>
            {subcategories.map((subcategory) => (
              <CategoryRow
                key={subcategory.key}
                look={present(subcategory)}
                testId={`subcategory-row-${subcategory.key}`}
                nested
                hidden={subcategory.hidden}
                onClick={() => edit(subcategory)}
              />
            ))}
            <CategoryRow
              look={{
                label: t("categorySettings.subcategories.add"),
                Icon: Plus,
                classes: categoryClasses(group.color),
              }}
              testId={`subcategory-add-${group.key}`}
              nested
              disabled={isGroupFull}
              onClick={() =>
                setDraft({
                  defaults: newSubcategoryInput(currentGroup.id, group.key),
                  groupColor: group.color,
                })
              }
            />
            {isGroupFull && (
              <p className="text-muted-foreground py-3 pr-4 pl-10 text-sm">
                {t("categorySettings.errors.limitReached", {
                  max: visibleCustomLimit(SUBCATEGORY_KIND),
                })}
              </p>
            )}
          </>
        )}
      </div>
    );
  };

  const list = (items: ResolvedCategory[]) =>
    items.map((category) =>
      kind === "expense" && holdsSubcategories(category.key) ? (
        groupWithSubcategories(category)
      ) : (
        <CategoryRow
          key={category.key}
          look={present(category)}
          testId={`category-row-${category.key}`}
          onClick={() => edit(category)}
        />
      ),
    );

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
        onClick={() =>
          setDraft({
            defaults: newCategoryInput(currentGroup.id, kind, categories),
          })
        }
      >
        <Plus />
        {t("categorySettings.add")}
      </Button>
      {isFull && (
        <p className="text-muted-foreground text-sm">
          {t("categorySettings.errors.limitReached", {
            max: visibleCustomLimit(kind),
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
          {...draft}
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

function CategoryRow({
  look: { label, Icon, classes },
  testId,
  onClick,
  hint,
  expanded,
  nested = false,
  hidden = false,
  disabled = false,
  action,
}: {
  look: Pick<CategoryPresentation, "label" | "Icon" | "classes">;
  testId: string;
  onClick: () => void;
  hint?: string;
  expanded?: boolean;
  nested?: boolean;
  hidden?: boolean;
  disabled?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        data-testid={testId}
        aria-expanded={expanded}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "hover:bg-muted flex min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
          nested ? "pl-10" : "pl-4",
        )}
      >
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            classes.bg,
          )}
        >
          <Icon className={cn("size-4", classes.text)} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className={cn(
              "line-clamp-1 font-medium",
              hidden && "text-muted-foreground",
            )}
          >
            {label}
          </span>
          {hint && (
            <span className="text-muted-foreground text-xs">{hint}</span>
          )}
        </span>
        {hidden && <EyeOff className="text-muted-foreground size-4 shrink-0" />}
        <ChevronRight
          className={cn(
            "text-muted-foreground size-4 shrink-0 transition-transform",
            expanded && "rotate-90",
          )}
        />
      </button>
      {action}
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
