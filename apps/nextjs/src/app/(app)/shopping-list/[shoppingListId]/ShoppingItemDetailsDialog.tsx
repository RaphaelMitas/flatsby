"use client";

import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  Check,
  ChevronRight,
  CircleCheck,
  CirclePlus,
  Hand,
  Pencil,
  Trash,
  Undo2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import { Button } from "@flatsby/ui/button";
import { getCategoryData } from "@flatsby/ui/categories";
import { Dialog, DialogContent, DialogTitle } from "@flatsby/ui/dialog";
import { initials } from "@flatsby/validators/initials";
import {
  canClaim,
  claimerName,
  itemClaimer,
  itemHistory,
} from "@flatsby/validators/shopping-list";

interface ShoppingItemDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ShoppingListItem;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
  onAssign: (groupMemberId: number | null) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ShoppingItemDetailsDialog({
  open,
  onOpenChange,
  ...props
}: ShoppingItemDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        data-testid={`shopping-list-item-details-${props.item.id}`}
        className="max-w-md gap-0"
      >
        <ItemDetails {...props} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ItemDetails({
  item,
  groupMembers,
  currentMemberId,
  onAssign,
  onEdit,
  onDelete,
  close,
}: Omit<ShoppingItemDetailsDialogProps, "open" | "onOpenChange"> & {
  close: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [picking, setPicking] = useState(false);
  const categoryData = getCategoryData(item.categoryId);
  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const history = itemHistory(item, groupMembers, t, locale);
  const claimable = !item.isPending && canClaim(item, currentMemberId);

  const assign = (groupMemberId: number | null) => {
    onAssign(groupMemberId);
    close();
  };

  const people = [...groupMembers].sort(
    (a, b) =>
      Number(b.id === currentMemberId) - Number(a.id === currentMemberId),
  );

  return (
    <>
      {picking ? (
        <>
          <DialogTitle className="mb-2 pr-6 text-lg">
            {t("shoppingList.item.whoIsGettingItTitle", { name: item.name })}
          </DialogTitle>
          <div className="divide-y">
            {people.map((member) => (
              <PickerRow
                key={member.id}
                testId={`shopping-list-item-claimer-${member.id}`}
                selected={item.claimedByGroupMemberId === member.id}
                onClick={() => assign(member.id)}
              >
                <Initial
                  letter={initials(member.user.name.trim(), 1)}
                  mine={member.id === currentMemberId}
                  large
                />
                <span>{member.user.name}</span>
                {member.id === currentMemberId && (
                  <span className="text-muted-foreground text-sm">
                    {t("shoppingList.item.you")}
                  </span>
                )}
              </PickerRow>
            ))}
            <PickerRow
              testId="shopping-list-item-claimer-nobody"
              selected={item.claimedByGroupMemberId === null}
              onClick={() => assign(null)}
            >
              <span className="border-muted-foreground size-10 rounded-full border border-dashed" />
              <span className="text-muted-foreground">
                {t("shoppingList.item.nobody")}
              </span>
            </PickerRow>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-4 pr-6">
            <div className="bg-muted flex size-12 shrink-0 items-center justify-center rounded-xl">
              <categoryData.icon
                size={24}
                className={categoryData.colorClasses.base}
              />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle
                className={cn(
                  "truncate text-xl",
                  item.completed && "text-muted-foreground line-through",
                )}
              >
                {item.name}
              </DialogTitle>
              <div
                className={cn(
                  "text-sm font-medium",
                  categoryData.colorClasses.base,
                )}
              >
                {t(categoryData.name)}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t">
            <Fact icon={CirclePlus} label={t("shoppingList.item.added")}>
              <FactValue>{history.added}</FactValue>
            </Fact>
            {history.done && (
              <Fact icon={CircleCheck} label={t("shoppingList.item.done")}>
                <FactValue>{history.done}</FactValue>
              </Fact>
            )}
            {claimable && (
              <Fact
                icon={Hand}
                label={t("shoppingList.item.whoIsGettingIt")}
                onClick={() => setPicking(true)}
                testId={`shopping-list-item-details-claimer-${item.id}`}
              >
                {claimer ? (
                  <>
                    <Initial letter={claimer.initial} mine={claimer.mine} />
                    <FactValue>{claimerName(claimer, t)}</FactValue>
                  </>
                ) : (
                  <FactValue muted>
                    {t("shoppingList.item.nobodyYet")}
                  </FactValue>
                )}
              </Fact>
            )}
          </div>

          {claimable &&
            (claimer?.mine ? (
              <Button
                variant="outline"
                size="lg"
                className="mt-5 w-full"
                data-testid={`shopping-list-item-details-unclaim-${item.id}`}
                onClick={() => assign(null)}
              >
                <Undo2 />
                {t("shoppingList.item.unclaim")}
              </Button>
            ) : (
              <Button
                size="lg"
                className="mt-5 w-full"
                data-testid={`shopping-list-item-details-claim-${item.id}`}
                onClick={() => assign(currentMemberId ?? null)}
              >
                <Hand />
                {t("shoppingList.item.claim")}
              </Button>
            ))}

          {!item.isPending && (
            <div className="mt-2 flex gap-2">
              <Button
                variant="ghost"
                className="text-muted-foreground flex-1"
                data-testid={`shopping-list-item-details-edit-${item.id}`}
                onClick={() => {
                  close();
                  onEdit();
                }}
              >
                <Pencil />
                {t("common.edit")}
              </Button>
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive flex-1"
                data-testid={`shopping-list-item-details-delete-${item.id}`}
                onClick={() => {
                  close();
                  onDelete();
                }}
              >
                <Trash />
                {t("common.delete")}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function Fact({
  icon: Icon,
  label,
  onClick,
  testId,
  children,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  testId?: string;
  children: ReactNode;
}) {
  const content = (
    <>
      <Icon size={18} className="text-muted-foreground shrink-0" />
      <span className="text-muted-foreground flex-1 truncate text-left text-sm">
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-2">{children}</span>
      {onClick && (
        <ChevronRight size={18} className="text-muted-foreground shrink-0" />
      )}
    </>
  );
  const className = "flex w-full items-center gap-3 border-b py-3.5";
  return onClick ? (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={cn(className, "hover:bg-muted/50 cursor-pointer")}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

function FactValue({
  muted,
  children,
}: {
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "truncate text-sm",
        muted ? "text-muted-foreground" : "font-medium",
      )}
    >
      {children}
    </span>
  );
}

function PickerRow({
  testId,
  selected,
  onClick,
  children,
}: {
  testId: string;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      onClick={onClick}
      className="hover:bg-muted/50 flex w-full cursor-pointer items-center gap-3 py-3 text-left"
    >
      {children}
      <span className="flex-1" />
      {selected && <Check size={18} />}
    </button>
  );
}

function Initial({
  letter,
  mine,
  large,
}: {
  letter: string;
  mine: boolean;
  large?: boolean;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        large ? "size-10 text-sm" : "size-6 text-xs",
        mine
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground",
      )}
    >
      {letter}
    </span>
  );
}
