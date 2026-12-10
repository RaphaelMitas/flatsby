import type { BottomSheetModal } from "@expo/ui/community/bottom-sheet";
import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import type { ReactNode, RefObject } from "react";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "use-intl";

import { initials } from "@flatsby/validators/initials";
import {
  canClaim,
  claimerName,
  itemClaimer,
  itemHistory,
} from "@flatsby/validators/shopping-list";

import type { IconProps } from "~/lib/ui/custom/icons/Icon";
import { Button } from "~/lib/ui/button";
import Icon from "~/lib/ui/custom/icons/Icon";
import { SheetModal } from "~/lib/ui/sheet-modal";
import { cn } from "~/lib/utils";
import { shoppingListMutations } from "~/utils/api";
import { e2eAccessibilityOverride } from "~/utils/e2e";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { getCategoryData } from "./ShoppingListCategory";
import { editItemHref } from "./ShoppingListUtils";

interface ShoppingItemDetailsSheetProps {
  sheetRef: RefObject<BottomSheetModal | null>;
  item: ShoppingListItem | undefined;
  groupId: number;
  shoppingListId: number;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
}

export function ShoppingItemDetailsSheet({
  sheetRef,
  item,
  groupId,
  shoppingListId,
  groupMembers,
  currentMemberId,
}: ShoppingItemDetailsSheetProps) {
  const t = useTranslations();
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState<ShoppingListItem | null>(null);
  const afterDismiss = useRef<(() => void) | null>(null);

  const claimMutation = useMutation(shoppingListMutations.claim);
  const deleteMutation = useMutation(shoppingListMutations.delete);

  const closeThen = (run: () => void) => {
    afterDismiss.current = run;
    sheetRef.current?.dismiss();
  };

  const assign = (groupMemberId: number | null) => {
    if (item)
      claimMutation.mutate({
        id: item.id,
        groupMemberId,
        groupId,
        shoppingListId,
      });
    sheetRef.current?.dismiss();
  };

  return (
    <>
      <SheetModal
        ref={sheetRef}
        onDismiss={() => {
          setPicking(false);
          const run = afterDismiss.current;
          afterDismiss.current = null;
          run?.();
        }}
      >
        <View className="px-5 pb-10">
          {item &&
            (picking ? (
              <ClaimerPicker
                item={item}
                groupMembers={groupMembers}
                currentMemberId={currentMemberId}
                onPick={assign}
              />
            ) : (
              <ItemDetails
                item={item}
                groupMembers={groupMembers}
                currentMemberId={currentMemberId}
                onPickClaimer={() => setPicking(true)}
                onAssign={assign}
                onEdit={() => closeThen(() => router.push(editItemHref(item)))}
                onDelete={() => closeThen(() => setDeleting(item))}
              />
            ))}
        </View>
      </SheetModal>

      <DeleteConfirmationModal
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate({ id: deleting.id });
          setDeleting(null);
        }}
        itemName={deleting?.name ?? ""}
        title={t("shoppingList.item.deleteTitle")}
        description={t("shoppingList.item.deleteDescription", {
          name: deleting?.name ?? "",
        })}
      />
    </>
  );
}

function ItemDetails({
  item,
  groupMembers,
  currentMemberId,
  onPickClaimer,
  onAssign,
  onEdit,
  onDelete,
}: {
  item: ShoppingListItem;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
  onPickClaimer: () => void;
  onAssign: (groupMemberId: number | null) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const categoryData = getCategoryData({ categoryId: item.categoryId });
  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const history = itemHistory(item, groupMembers, t, locale);
  const claimable = canClaim(item, currentMemberId);

  return (
    <View testID="shopping-list-item-details">
      <View className="flex-row items-center gap-3">
        <Icon
          name={categoryData.iconName}
          size={28}
          className={categoryData.color}
        />
        <View className="flex-1">
          <Text
            className={cn(
              "text-foreground text-xl font-semibold",
              item.completed && "text-muted-foreground line-through",
            )}
          >
            {item.name}
          </Text>
          <Text className={cn("text-sm font-medium", categoryData.color)}>
            {t(categoryData.name)}
          </Text>
        </View>
      </View>

      <View className="border-border mt-5 border-t">
        <Fact icon="circle-plus" label={t("shoppingList.item.added")}>
          <FactValue>{history.added}</FactValue>
        </Fact>
        {history.done && (
          <Fact icon="circle-check" label={t("shoppingList.item.done")}>
            <FactValue>{history.done}</FactValue>
          </Fact>
        )}
        {claimable && (
          <Fact
            icon="hand"
            label={t("shoppingList.item.whoIsGettingIt")}
            onPress={onPickClaimer}
            testID="shopping-list-item-details-claimer"
          >
            {claimer ? (
              <>
                <Initial letter={claimer.initial} mine={claimer.mine} />
                <FactValue>{claimerName(claimer, t)}</FactValue>
              </>
            ) : (
              <FactValue muted>{t("shoppingList.item.nobodyYet")}</FactValue>
            )}
          </Fact>
        )}
      </View>

      {claimable &&
        (claimer?.mine ? (
          <Button
            testID="shopping-list-item-details-unclaim"
            title={t("shoppingList.item.unclaim")}
            variant="outline"
            icon="undo-2"
            className="mt-5"
            onPress={() => onAssign(null)}
          />
        ) : (
          <Button
            testID="shopping-list-item-details-claim"
            title={t("shoppingList.item.claim")}
            icon="hand"
            className="mt-5"
            onPress={() => onAssign(currentMemberId ?? null)}
          />
        ))}

      <View className="mt-2 flex-row gap-2">
        <Button
          testID="shopping-list-item-details-edit"
          title={t("common.edit")}
          variant="ghost"
          icon="pencil"
          iconColor="muted-foreground"
          textClassName="text-muted-foreground"
          className="flex-1"
          onPress={onEdit}
        />
        <Button
          testID="shopping-list-item-details-delete"
          title={t("common.delete")}
          variant="ghost"
          icon="trash-2"
          iconColor="destructive"
          textClassName="text-destructive"
          className="flex-1"
          onPress={onDelete}
        />
      </View>
    </View>
  );
}

function ClaimerPicker({
  item,
  groupMembers,
  currentMemberId,
  onPick,
}: {
  item: ShoppingListItem;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
  onPick: (groupMemberId: number | null) => void;
}) {
  const t = useTranslations();
  const people = [...groupMembers].sort(
    (a, b) =>
      Number(b.id === currentMemberId) - Number(a.id === currentMemberId),
  );

  return (
    <View testID="shopping-list-item-claimer-picker">
      <Text className="text-foreground mb-2 text-lg font-semibold">
        {t("shoppingList.item.whoIsGettingItTitle", { name: item.name })}
      </Text>
      {people.map((member) => (
        <PickerRow
          key={member.id}
          testID={`shopping-list-item-claimer-${member.user.name}`}
          selected={item.claimedByGroupMemberId === member.id}
          onPress={() => onPick(member.id)}
        >
          <Initial
            letter={initials(member.user.name.trim(), 1)}
            mine={member.id === currentMemberId}
            large
          />
          <Text className="text-foreground text-base">{member.user.name}</Text>
          {member.id === currentMemberId && (
            <Text className="text-muted-foreground text-sm">
              {t("shoppingList.item.you")}
            </Text>
          )}
        </PickerRow>
      ))}
      <PickerRow
        testID="shopping-list-item-claimer-nobody"
        selected={item.claimedByGroupMemberId === null}
        onPress={() => onPick(null)}
        last
      >
        <View className="border-muted-foreground size-10 rounded-full border border-dashed" />
        <Text className="text-muted-foreground text-base">
          {t("shoppingList.item.nobody")}
        </Text>
      </PickerRow>
    </View>
  );
}

function PickerRow({
  testID,
  selected,
  onPress,
  last,
  children,
}: {
  testID: string;
  selected: boolean;
  onPress: () => void;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      testID={testID}
      accessible={e2eAccessibilityOverride()}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        "flex-row items-center gap-3 py-3",
        !last && "border-border border-b",
      )}
    >
      {children}
      <View className="flex-1" />
      {selected && <Icon name="check" size={18} color="foreground" />}
    </Pressable>
  );
}

function Fact({
  icon,
  label,
  onPress,
  testID,
  children,
}: {
  icon: IconProps["name"];
  label: string;
  onPress?: () => void;
  testID?: string;
  children: ReactNode;
}) {
  return (
    <Pressable
      testID={testID}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      className="border-border flex-row items-center gap-3 border-b py-3.5"
    >
      <Icon name={icon} size={18} color="muted-foreground" />
      <Text className="text-muted-foreground flex-1 text-sm" numberOfLines={1}>
        {label}
      </Text>
      <View className="shrink flex-row items-center gap-2">{children}</View>
      {onPress && (
        <Icon name="chevron-right" size={18} color="muted-foreground" />
      )}
    </Pressable>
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
    <Text
      numberOfLines={1}
      className={cn(
        "shrink text-sm",
        muted ? "text-muted-foreground" : "text-foreground font-medium",
      )}
    >
      {children}
    </Text>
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
    <View
      className={cn(
        "items-center justify-center rounded-full",
        large ? "size-10" : "size-6",
        mine ? "bg-primary" : "bg-muted",
      )}
    >
      <Text
        className={cn(
          "font-semibold",
          large ? "text-sm" : "text-xs",
          mine ? "text-primary-foreground" : "text-muted-foreground",
        )}
      >
        {letter}
      </Text>
    </View>
  );
}
