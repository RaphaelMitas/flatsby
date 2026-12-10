import type { CategoryId } from "@flatsby/validators/categories";
import type { ShoppingListItem as ShoppingListItemType } from "@flatsby/validators/shopping-list";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import ReanimatedSwipeable, {
  SwipeDirection,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "use-intl";

import { canToggleClaim, itemClaimer } from "@flatsby/validators/shopping-list";

import { Button } from "~/lib/ui/button";
import { CenteredModal } from "~/lib/ui/centered-modal";
import { cn } from "~/lib/utils";
import { shoppingListMutations } from "~/utils/api";
import { e2eAccessibilityOverride } from "~/utils/e2e";
import { useIsOnline } from "~/utils/live-query";
import { useReviewNudge } from "~/utils/useReviewNudge";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { useSwipeActions } from "../SwipeActions";
import { ShoppingItemDisplay } from "./ShoppingItemDisplay";
import { getCategoryData } from "./ShoppingListCategory";
import { shoppingListItemsOptions } from "./ShoppingListUtils";

export interface ShoppingListItemProps {
  groupId: number;
  shoppingListId: number;
  item: ShoppingListItemType;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
  selectedCategory: CategoryId | null;
}

const ShoppingListItem = ({
  groupId,
  shoppingListId,
  item,
  groupMembers,
  currentMemberId,
  selectedCategory,
}: ShoppingListItemProps) => {
  const t = useTranslations();
  const locale = useLocale();
  const [showDetails, setShowDetails] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const recordHappyAction = useReviewNudge();

  const categoryData = getCategoryData({ categoryId: item.categoryId });
  const online = useIsOnline();

  const updateShoppingListItemMutation = useMutation(
    shoppingListMutations.update,
  );

  const deleteShoppingListItemMutation = useMutation(
    shoppingListMutations.delete,
  );

  const claimShoppingListItemMutation = useMutation(
    shoppingListMutations.claim,
  );

  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const claimedBy = claimer
    ? claimer.name === null
      ? t("shoppingList.item.claimedBySomeone")
      : t("shoppingList.item.claimedBy", { name: claimer.name })
    : undefined;
  const canClaim = canToggleClaim(item, claimer, currentMemberId);

  const createdByMember = groupMembers.find(
    (m) => m.id === item.createdByGroupMemberId,
  );
  const completedByMember = groupMembers.find(
    (m) => m.id === item.completedByGroupMemberId,
  );

  const handleCheckboxToggle = () => {
    const isLastOpenItem =
      selectedCategory === null &&
      (queryClient
        .getQueryData(
          shoppingListItemsOptions(groupId, shoppingListId).queryKey,
        )
        ?.pages.every(
          (page) =>
            !page.success ||
            page.data.items.every((i) => i.completed || i.id === item.id),
        ) ??
        false);
    updateShoppingListItemMutation.mutate({
      ...item,
      completed: !item.completed,
    });
    if (!item.completed)
      void recordHappyAction(isLastOpenItem ? "list_cleared" : undefined);
  };

  const handleEdit = () => {
    router.push({
      pathname: "/shoppingList/edit-item",
      params: {
        itemId: item.id.toString(),
        name: item.name,
        categoryId: item.categoryId,
        completed: item.completed.toString(),
      },
    });
  };

  const handleClaim = (claimed: boolean) => {
    setShowDetails(false);
    claimShoppingListItemMutation.mutate({
      id: item.id,
      claimed,
      groupId,
      shoppingListId,
    });
  };

  const handleDelete = () => {
    setShowDeleteModal(false);
    swipeableRef.current?.close();
    deleteShoppingListItemMutation.mutate({ id: item.id });
  };

  const { swipeableProps, guardPress } = useSwipeActions({
    leftAction: {
      text: t("common.edit"),
      className: "bg-info",
      textClassName: "text-info-foreground",
    },
    rightAction: {
      text: t("common.delete"),
      className: "bg-destructive",
      textClassName: "text-destructive-foreground",
    },
  });

  const swipeableRef = useRef<SwipeableMethods>(null);

  return (
    <>
      <ReanimatedSwipeable
        ref={swipeableRef}
        friction={2}
        leftThreshold={40}
        rightThreshold={40}
        {...swipeableProps}
        onSwipeableOpen={(direction) => {
          if (direction === SwipeDirection.RIGHT) {
            swipeableRef.current?.close();
            handleEdit();
          } else {
            swipeableRef.current?.close();
            setShowDeleteModal(true);
          }
        }}
      >
        <Pressable
          accessible={e2eAccessibilityOverride()}
          onPress={guardPress(() => setShowDetails(true))}
        >
          <ShoppingItemDisplay
            name={item.name}
            completed={item.completed}
            categoryId={item.categoryId}
            onCheckedChange={guardPress(handleCheckboxToggle)}
            unsynced={item.isPending && !online}
            claimer={claimer}
            claimedBy={claimedBy}
            checkboxTestID={`shopping-list-item-checkbox-${item.name}`}
            testID={`shopping-list-item-${item.name}`}
          />
        </Pressable>
      </ReanimatedSwipeable>

      <CenteredModal
        visible={showDetails}
        onClose={() => setShowDetails(false)}
      >
        <View className="flex-row justify-between gap-4">
          <View className="flex-1">
            <Text className="text-foreground text-sm font-medium">
              {item.name}
            </Text>
            <Text className="text-muted-foreground text-xs">
              {item.completed
                ? t("shoppingList.item.doneBy", {
                    name:
                      completedByMember?.user.name ??
                      t("shoppingList.item.unknownMember"),
                    date: item.completedAt?.toLocaleDateString(locale) ?? "",
                  })
                : t("shoppingList.item.addedBy", {
                    name:
                      createdByMember?.user.name ??
                      t("shoppingList.item.unknownMember"),
                    date: item.createdAt.toLocaleDateString(locale),
                  })}
            </Text>
          </View>

          <View className="items-center justify-center">
            <Text className={cn("text-xs font-medium", categoryData.color)}>
              {t(categoryData.name)}
            </Text>
          </View>
        </View>

        {claimer && !claimer.mine && (
          <Text className="text-muted-foreground mt-4 text-sm">
            {claimedBy}
          </Text>
        )}
        {canClaim && (
          <Button
            testID={
              claimer
                ? "shopping-list-item-details-unclaim"
                : "shopping-list-item-details-claim"
            }
            title={
              claimer
                ? t("shoppingList.item.unclaim")
                : t("shoppingList.item.claim")
            }
            variant="outline"
            icon={claimer ? "undo-2" : "hand"}
            className="mt-4"
            onPress={() => handleClaim(!claimer)}
          />
        )}

        <View className="mt-4 flex-row gap-3">
          <Button
            testID="shopping-list-item-details-edit"
            title={t("common.edit")}
            variant="outline"
            icon="pencil"
            className="flex-1"
            onPress={() => {
              setShowDetails(false);
              handleEdit();
            }}
          />
          <Button
            testID="shopping-list-item-details-delete"
            title={t("common.delete")}
            variant="outline"
            icon="trash-2"
            iconColor="destructive"
            textClassName="text-destructive"
            className="flex-1"
            onPress={() => {
              setShowDetails(false);
              setShowDeleteModal(true);
            }}
          />
        </View>
        <Button
          testID="shopping-list-item-details-close"
          title={t("common.close")}
          variant="secondary"
          className="mt-3"
          onPress={() => setShowDetails(false)}
        />
      </CenteredModal>

      <DeleteConfirmationModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        itemName={item.name}
        title={t("shoppingList.item.deleteTitle")}
        description={t("shoppingList.item.deleteDescription", {
          name: item.name,
        })}
      />
    </>
  );
};

export default ShoppingListItem;
