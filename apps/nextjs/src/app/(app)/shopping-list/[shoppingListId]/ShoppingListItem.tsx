"use client";

import type { BoughtThing } from "@flatsby/validators/bought-before";
import type {
  NamedMember,
  ShoppingListItem,
} from "@flatsby/validators/shopping-list";
import type { ComponentProps, ReactNode } from "react";
import { CornerDownLeft, Minus, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { isPendingId } from "@flatsby/api/resultMutation";
import { cn } from "@flatsby/ui";
import { Checkbox } from "@flatsby/ui/checkbox";
import { formatDateShort, omitYearForAYear } from "@flatsby/validators/dates";
import { claimedByLabel, itemClaimer } from "@flatsby/validators/shopping-list";

import type { ShoppingListChanges } from "./useShoppingListItems";
import { CategorySelector } from "./CategorySelector";
import { ClaimerAvatar } from "./ClaimerAvatar";

export interface RowContext {
  stillOffered: (categoryId: string) => string;
  groupMembers: NamedMember[];
  currentMemberId: number;
  changes: ShoppingListChanges;
  onOpen: (item: ShoppingListItem) => void;
}

export const rowId = (id: number) => `shopping-list-row-${id}`;

export const scrollIntoView = (row: HTMLElement | null) => {
  requestAnimationFrame(() =>
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
  );
};

function Row({
  enter = false,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { enter?: boolean }) {
  return (
    <div
      data-row
      className={cn(
        "group/row has-focus-visible:bg-muted -mx-2 flex min-h-11 scroll-my-4 items-center gap-2 rounded-md px-2",
        enter && "bg-muted",
        className,
      )}
      {...props}
    >
      {children}
      <CornerDownLeft
        className={cn(
          "text-muted-foreground size-4 shrink-0 group-has-focus-visible/row:block",
          !enter && "hidden",
        )}
      />
    </div>
  );
}

function RowButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "focus-visible:ring-ring flex min-w-0 cursor-pointer items-center gap-3 rounded-sm px-1 py-1.5 text-left wrap-anywhere transition-colors outline-none focus-visible:ring-2 disabled:cursor-default",
        className,
      )}
      {...props}
    />
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <span className="text-muted-foreground shrink-0 px-1 text-sm">
    {children}
  </span>
);

export function ItemRow({
  item,
  context: { groupMembers, currentMemberId, changes, onOpen },
  landed = false,
  enter = false,
}: {
  item: ShoppingListItem;
  context: RowContext;
  landed?: boolean;
  enter?: boolean;
}) {
  const t = useTranslations();
  const pending = isPendingId(item.id);
  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const claimLabel = claimer ? claimedByLabel(claimer, t) : undefined;

  return (
    <Row
      id={rowId(item.id)}
      ref={landed ? scrollIntoView : undefined}
      data-testid={`shopping-list-item-${item.id}`}
      className={cn(landed && "motion-safe:animate-landed")}
      enter={enter}
    >
      <Checkbox
        aria-label={item.name}
        checked={item.completed}
        disabled={pending}
        onCheckedChange={(checked) =>
          changes.update(item, {
            completed: checked === true,
            tickedAt: new Date(),
          })
        }
        className="size-5 cursor-pointer before:absolute before:-inset-y-3.5 before:-right-2 before:-left-14"
      />
      <RowButton
        disabled={pending}
        onClick={() => onOpen(item)}
        className={cn(
          "flex-1",
          item.completed && "text-muted-foreground line-through",
        )}
      >
        {item.name}
      </RowButton>
      {claimer && (
        <ClaimerAvatar
          data-testid={`shopping-list-item-claimed-${item.id}`}
          role="img"
          title={claimLabel}
          aria-label={claimLabel}
          claimer={claimer}
          size="xs"
        />
      )}
      {enter && <Note>{t("shoppingList.item.onTheList")}</Note>}
    </Row>
  );
}

export function BoughtRow({
  thing,
  open,
  context: { stillOffered, currentMemberId, changes, onOpen },
  enter,
  onToggle,
}: {
  thing: BoughtThing;
  open: ShoppingListItem | undefined;
  context: RowContext;
  enter: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("shoppingList.item");
  const locale = useLocale();
  const Icon = open ? Minus : Plus;
  const locked =
    open !== undefined &&
    (open.createdByGroupMemberId !== currentMemberId || isPendingId(open.id));
  const { name, categoryId } = thing;

  const toggle = () => {
    if (locked) return;
    if (open) changes.remove(open);
    else changes.add([name], stillOffered(categoryId));
    onToggle();
  };

  return (
    <Row
      data-testid={`bought-before-${thing.id}`}
      className="md:hover:bg-muted transition-colors"
      enter={enter}
    >
      <RowButton
        title={t(open ? "takeOff" : "buyAgain")}
        aria-pressed={open !== undefined}
        aria-disabled={locked}
        onClick={toggle}
        className="-ml-1 flex-1"
      >
        <Icon
          className={cn(
            "size-5 shrink-0",
            !open && "text-muted-foreground",
            locked && "invisible",
          )}
        />
        <span className={cn(open && "font-medium")}>{name}</span>
      </RowButton>
      {open ? (
        <Note>{t("onTheList")}</Note>
      ) : (
        <RowButton
          aria-label={t("detailsOf", { name })}
          onClick={() => onOpen(thing)}
          className="text-muted-foreground hover:text-foreground shrink-0 text-sm tabular-nums"
        >
          {thing.completedAt &&
            formatDateShort(thing.completedAt, locale, omitYearForAYear)}
        </RowButton>
      )}
    </Row>
  );
}

export function AddRow({
  names,
  again,
  disabled,
  categoryId,
  onCategoryChange,
  enter,
  onAdd,
}: {
  names: string[];
  again: boolean;
  disabled: boolean;
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;
  enter: boolean;
  onAdd: () => void;
}) {
  const t = useTranslations("shoppingList");
  const [name, ...others] = names;
  const label = () => {
    if (!name) return t("allOnTheList");
    if (others.length > 0) return t("addMany", { count: names.length });
    return again ? t("again", { name }) : name;
  };

  return (
    <Row enter={enter} className={cn(disabled && "opacity-50")}>
      <RowButton
        data-testid="shopping-list-add-item-button"
        disabled={disabled}
        onClick={onAdd}
        className="-ml-1 flex-1 py-2"
      >
        <Plus className="size-5 shrink-0" />
        {label()}
      </RowButton>
      {!again && name && others.length === 0 && <Note>{t("newThing")}</Note>}
      {!again && (
        <CategorySelector
          iconButton
          value={categoryId}
          onChange={onCategoryChange}
        />
      )}
    </Row>
  );
}
