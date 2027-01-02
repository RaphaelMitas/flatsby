import type {
  NamedMember,
  ShoppingListItem as ShoppingListItemType,
} from "@flatsby/validators/shopping-list";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRef } from "react";
import { Pressable } from "react-native";
import ReanimatedSwipeable, {
  SwipeDirection,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { claimedByLabel, itemClaimer } from "@flatsby/validators/shopping-list";

import type { ShopRow } from "./ShoppingItemDisplay";
import { useCategories } from "~/components/categories/useCategories";
import { shoppingListMutations } from "~/utils/api";
import { e2eAccessibilityOverride } from "~/utils/e2e";
import { useIsOnline } from "~/utils/live-query";
import { useReviewNudge } from "~/utils/useReviewNudge";
import { useSwipeActions } from "../SwipeActions";
import { ShoppingItemDisplay } from "./ShoppingItemDisplay";
import { editItemHref, shoppingListItemsOptions } from "./ShoppingListUtils";

export interface ShoppingListItemProps {
  groupId: number;
  shoppingListId: number;
  item: ShoppingListItemType;
  groupMembers: NamedMember[];
  currentMemberId: number | undefined;
  selectedCategory: string | null;
  shopRow?: ShopRow;
  onOpenDetails: (itemId: number) => void;
  onDelete: (item: ShoppingListItemType) => void;
}

const ShoppingListItem = ({
  groupId,
  shoppingListId,
  item,
  groupMembers,
  currentMemberId,
  selectedCategory,
  shopRow,
  onOpenDetails,
  onDelete,
}: ShoppingListItemProps) => {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const router = useRouter();
  const recordHappyAction = useReviewNudge();

  const category = useCategories("shopping").get(item.categoryId);
  const online = useIsOnline();

  const updateShoppingListItemMutation = useMutation(
    shoppingListMutations.update,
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
      tickedAt: item.completed ? undefined : new Date(),
    });
    if (!item.completed)
      void recordHappyAction(isLastOpenItem ? "list_cleared" : undefined);
  };

  const handleEdit = () => router.push(editItemHref(item));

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
          onDelete(item);
        }
      }}
    >
      <Pressable
        accessible={e2eAccessibilityOverride()}
        accessibilityState={{ checked: item.completed }}
        onPress={guardPress(() => onOpenDetails(item.id))}
      >
        <ShoppingItemDisplay
          name={item.name}
          completed={item.completed}
          category={category}
          shopRow={shopRow}
          onCheckedChange={guardPress(handleCheckboxToggle)}
          unsynced={item.isPending && !online}
          claimer={claimer}
          claimedBy={claimer ? claimedByLabel(claimer, t) : undefined}
          checkboxTestID={`shopping-list-item-checkbox-${item.name}`}
          testID={`shopping-list-item-${item.name}`}
        />
      </Pressable>
    </ReanimatedSwipeable>
  );
};

export default ShoppingListItem;
