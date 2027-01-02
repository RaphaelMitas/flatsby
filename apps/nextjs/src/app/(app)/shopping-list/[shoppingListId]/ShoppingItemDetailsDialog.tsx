"use client";

import type { BoughtThing } from "@flatsby/validators/bought-before";
import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@flatsby/ui/alert-dialog";
import { Button } from "@flatsby/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@flatsby/ui/dialog";
import { meFirst } from "@flatsby/validators/group";
import {
  canClaim,
  claimerName,
  itemClaimer,
  itemHistory,
  memberClaimer,
} from "@flatsby/validators/shopping-list";

import type { RowContext } from "./ShoppingListItem";
import { useCategories } from "~/hooks/use-categories";
import { ClaimerAvatar } from "./ClaimerAvatar";
import { ShoppingListItemEditForm } from "./ShoppingListItemEditForm";

interface ShoppingItemDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ShoppingListItem | BoughtThing;
  context: RowContext;
}

export function ShoppingItemDetailsDialog({
  open,
  onOpenChange,
  ...props
}: ShoppingItemDetailsDialogProps) {
  const opener = useRef<HTMLElement>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-md gap-0"
        onOpenAutoFocus={() => {
          if (document.activeElement instanceof HTMLElement)
            opener.current = document.activeElement;
        }}
        onCloseAutoFocus={() => opener.current?.focus()}
      >
        <ItemDetails {...props} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ItemDetails({
  item,
  context: { groupMembers, currentMemberId, changes },
  close,
}: Omit<ShoppingItemDetailsDialogProps, "open" | "onOpenChange"> & {
  close: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const isBought = "timesBought" in item;
  const timesBought = isBought ? item.timesBought : 1;
  const category = useCategories("shopping").get(item.categoryId);
  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const history = itemHistory(item, groupMembers, t, locale);
  const claimable = canClaim(item, currentMemberId);

  const deleteIt = () => {
    close();
    changes.remove(item, (isBought && item.completedAt) || undefined);
  };

  const assign = (groupMemberId: number | null) => {
    changes.claim(item, groupMemberId);
    close();
  };

  const people = meFirst(groupMembers, currentMemberId);

  if (editing)
    return (
      <>
        <DialogTitle className="mb-4 text-lg">
          {t("shoppingList.editItem")}
        </DialogTitle>
        <ShoppingListItemEditForm
          initialValues={{ name: item.name, categoryId: item.categoryId }}
          onSubmit={(values) => {
            changes.update(item, { ...values, everyPurchase: isBought });
            close();
          }}
          onCancel={() => setEditing(false)}
        />
      </>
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
                <ClaimerAvatar
                  claimer={memberClaimer(member, currentMemberId)}
                  size="lg"
                  letters={1}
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
              <category.Icon size={24} className={category.classes.text} />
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
              <div className={cn("text-sm font-medium", category.classes.text)}>
                {category.label}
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
                    <ClaimerAvatar claimer={claimer} size="sm" />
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
                onClick={() => assign(currentMemberId)}
              >
                <Hand />
                {t("shoppingList.item.claim")}
              </Button>
            ))}

          <div className="mt-2 flex gap-2">
            <Button
              variant="ghost"
              className="text-muted-foreground flex-1"
              data-testid={`shopping-list-item-details-edit-${item.id}`}
              onClick={() => setEditing(true)}
            >
              <Pencil />
              {t("common.edit")}
            </Button>
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive flex-1"
              data-testid={`shopping-list-item-details-delete-${item.id}`}
              onClick={() =>
                timesBought > 1 ? setConfirming(true) : deleteIt()
              }
            >
              <Trash />
              {t("common.delete")}
            </Button>
          </div>
        </>
      )}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("shoppingList.item.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("shoppingList.item.deletePurchases", {
                name: item.name,
                count: timesBought,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteIt}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
