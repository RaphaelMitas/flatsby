import type { CategoryId } from "@flatsby/validators/categories";
import type { ShoppingListItem as ShoppingListItemType } from "@flatsby/validators/shopping-list";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRef, useState } from "react";
import { Pressable } from "react-native";
import ReanimatedSwipeable, {
  SwipeDirection,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { claimedByLabel, itemClaimer } from "@flatsby/validators/shopping-list";

import { shoppingListMutations } from "~/utils/api";
import { e2eAccessibilityOverride } from "~/utils/e2e";
import { useIsOnline } from "~/utils/live-query";
import { useReviewNudge } from "~/utils/useReviewNudge";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { useSwipeActions } from "../SwipeActions";
import { ShoppingItemDisplay } from "./ShoppingItemDisplay";
import { editItemHref, shoppingListItemsOptions } from "./ShoppingListUtils";

export interface ShoppingListItemProps {
  groupId: number;
  shoppingListId: number;
  item: ShoppingListItemType;
  groupMembers: { id: number; user: { name: string } }[];
  currentMemberId: number | undefined;
  selectedCategory: CategoryId | null;
  onOpenDetails: (itemId: number) => void;
}

const ShoppingListItem = ({
  groupId,
  shoppingListId,
  item,
  groupMembers,
  currentMemberId,
  selectedCategory,
  onOpenDetails,
}: ShoppingListItemProps) => {
  const t = useTranslations();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const recordHappyAction = useReviewNudge();

  const online = useIsOnline();

  const updateShoppingListItemMutation = useMutation(
    shoppingListMutations.update,
  );

  const deleteShoppingListItemMutation = useMutation(
    shoppingListMutations.delete,
  );

  const claimer = itemClaimer(item, groupMembers, currentMemberId);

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

  const handleEdit = () => router.push(editItemHref(item));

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
          onPress={guardPress(() => onOpenDetails(item.id))}
        >
          <ShoppingItemDisplay
            name={item.name}
            completed={item.completed}
            categoryId={item.categoryId}
            onCheckedChange={guardPress(handleCheckboxToggle)}
            unsynced={item.isPending && !online}
            claimer={claimer}
            claimedBy={claimer ? claimedByLabel(claimer, t) : undefined}
            checkboxTestID={`shopping-list-item-checkbox-${item.name}`}
            testID={`shopping-list-item-${item.name}`}
          />
        </Pressable>
      </ReanimatedSwipeable>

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
