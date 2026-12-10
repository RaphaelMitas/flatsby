"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import "react-swipeable-list/dist/styles.css";

import type { ShoppingListInfiniteData } from "@flatsby/api/types";
import type {
  CategoryId,
  CategoryIdWithAiAutoSelect,
} from "@flatsby/validators/categories";
import type { ShoppingListItem as ShoppingListItemData } from "@flatsby/validators/shopping-list";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash } from "lucide-react";
import {
  LeadingActions,
  SwipeableList,
  SwipeableListItem,
  SwipeAction,
  TrailingActions,
} from "react-swipeable-list";

import { restoreSnapshot, resultMutation } from "@flatsby/api/resultMutation";
import {
  claimShoppingListItemInCache,
  removeShoppingListItemFromCache,
  updateShoppingListItemInCache,
} from "@flatsby/api/shoppingListItemsCache";
import { cn } from "@flatsby/ui";
import { getCategoryData } from "@flatsby/ui/categories";
import { Checkbox } from "@flatsby/ui/checkbox";
import { PAGE_SIZE } from "@flatsby/validators/pagination";
import { claimedByLabel, itemClaimer } from "@flatsby/validators/shopping-list";

import { useTRPC } from "~/trpc/react";
import { ShoppingItemDetailsDialog } from "./ShoppingItemDetailsDialog";
import { ShoppingListItemEditForm } from "./ShoppingListItemEditForm";
import { useShoppingListInvalidation } from "./useShoppingListInvalidation";

export interface ShoppingListItemProps {
  groupId: number;
  shoppingListId: number;
  item: ShoppingListItemData;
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
  const [showEditForm, setShowEditForm] = useState<boolean>(false);
  const [showDetails, setShowDetails] = useState(false);
  const categoryData = getCategoryData(item.categoryId);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { invalidateAll } = useShoppingListInvalidation(
    groupId,
    shoppingListId,
  );

  const itemsQueryKey = trpc.shoppingList.getShoppingListItems.infiniteQueryKey(
    {
      groupId,
      shoppingListId,
      limit: PAGE_SIZE.shoppingListItems,
      categoryId: selectedCategory ?? undefined,
    },
  );

  const optimisticItems = <TInput,>(
    patch: (
      old: ShoppingListInfiniteData | undefined,
      input: TInput,
    ) => ShoppingListInfiniteData | undefined,
  ) =>
    resultMutation({
      onMutate: async (input: TInput) => {
        await queryClient.cancelQueries({ queryKey: itemsQueryKey });
        const previous = queryClient.getQueryData(itemsQueryKey);
        queryClient.setQueryData(itemsQueryKey, (old) => patch(old, input));
        return [{ queryKey: itemsQueryKey, previous }];
      },
      rollback: restoreSnapshot(queryClient),
      onSettled: () => {
        invalidateAll();
      },
    });

  const updateShoppingListItemMutation = useMutation(
    trpc.shoppingList.updateShoppingListItem.mutationOptions(
      optimisticItems(updateShoppingListItemInCache),
    ),
  );

  const deleteShoppingListItemMutation = useMutation(
    trpc.shoppingList.deleteShoppingListItem.mutationOptions(
      optimisticItems((old, { id }: { id: number }) =>
        removeShoppingListItemFromCache(old, id),
      ),
    ),
  );

  const claimShoppingListItemMutation = useMutation(
    trpc.shoppingList.claimShoppingListItem.mutationOptions(
      optimisticItems(
        (
          old,
          { id, groupMemberId }: { id: number; groupMemberId: number | null },
        ) =>
          claimShoppingListItemInCache(old, {
            id,
            claimedByGroupMemberId: groupMemberId,
          }),
      ),
    ),
  );

  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const handleCheckboxChange = (completed: boolean) => {
    updateShoppingListItemMutation.mutate({
      ...item,
      completed,
    });
  };

  const handleEditItem = ({
    name,
    categoryId,
  }: {
    name: string;
    categoryId: CategoryIdWithAiAutoSelect;
  }) => {
    updateShoppingListItemMutation.mutate({
      ...item,
      name,
      categoryId,
    });
    setShowEditForm(false);
  };

  const editActions = () => (
    <LeadingActions>
      <SwipeAction onClick={() => setShowEditForm(true)}>
        <div className="bg-info text-info-foreground flex items-center rounded-lg p-4">
          {t("common.edit")}
        </div>
      </SwipeAction>
    </LeadingActions>
  );

  const handleDeleteItem = () => {
    deleteShoppingListItemMutation.mutate({
      id: item.id,
    });
  };

  const deleteActions = () => (
    <TrailingActions>
      <SwipeAction destructive={true} onClick={handleDeleteItem}>
        <div className="bg-error text-error-foreground flex items-center rounded-lg p-4">
          {t("common.delete")}
        </div>
      </SwipeAction>
    </TrailingActions>
  );

  return (
    <SwipeableList>
      <SwipeableListItem
        leadingActions={!showEditForm && !item.isPending ? editActions() : null}
        trailingActions={
          !showEditForm && !item.isPending ? deleteActions() : null
        }
      >
        <div
          id={`list-item-${item.id}`}
          data-testid={`shopping-list-item-${item.id}`}
          key={item.id}
          className={cn(
            "group bg-muted flex w-full items-center rounded-lg pr-4",
            !item.isPending && "md:hover:bg-foreground hover:text-background",
          )}
        >
          {showEditForm ? (
            <ShoppingListItemEditForm
              initialValues={{
                name: item.name,
                categoryId: item.categoryId,
                completed: item.completed,
              }}
              onSubmit={handleEditItem}
              onCancel={() => setShowEditForm(false)}
            />
          ) : (
            <>
              <div className="-m-2 flex items-center justify-center p-6">
                <Checkbox
                  checked={item.completed}
                  disabled={item.isPending}
                  onCheckedChange={(checked) =>
                    handleCheckboxChange(checked === true)
                  }
                  className="md:group-hover:bg-background md:group-hover:text-foreground cursor-pointer before:absolute before:-inset-y-6 before:-right-4 before:-left-6 before:content-[''] disabled:cursor-not-allowed disabled:opacity-100"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="flex flex-1 cursor-pointer justify-between gap-2 truncate p-3 pl-0"
              >
                <div
                  className={cn(
                    "md:group-hover:text-background flex-1 truncate text-left text-sm font-medium",
                    item.completed && "text-muted-foreground line-through",
                  )}
                >
                  {item.name}
                </div>
                {claimer && (
                  <span
                    data-testid={`shopping-list-item-claimed-${item.id}`}
                    role="img"
                    title={claimedByLabel(claimer, t)}
                    aria-label={claimedByLabel(claimer, t)}
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center self-center rounded-full text-xs font-medium",
                      claimer.mine
                        ? "bg-primary text-primary-foreground md:group-hover:bg-background md:group-hover:text-foreground"
                        : "bg-background text-muted-foreground",
                    )}
                  >
                    {claimer.initial}
                  </span>
                )}
                <div
                  className={cn(
                    "line-clamp-2 flex items-center gap-2 text-xs",
                    categoryData.colorClasses.base,
                    categoryData.colorClasses.hover,
                  )}
                >
                  <categoryData.icon size={20} />
                  {!claimer && <span>{t(categoryData.name)}</span>}
                </div>
              </button>
              <ShoppingItemDetailsDialog
                open={showDetails}
                onOpenChange={setShowDetails}
                item={item}
                groupMembers={groupMembers}
                currentMemberId={currentMemberId}
                onAssign={(groupMemberId) =>
                  claimShoppingListItemMutation.mutate({
                    id: item.id,
                    groupMemberId,
                  })
                }
                onEdit={() => setShowEditForm(true)}
                onDelete={handleDeleteItem}
              />
              <div className="ml-2 hidden gap-2 md:flex">
                <Pencil
                  data-testid={
                    item.isPending
                      ? undefined
                      : `shopping-list-item-edit-${item.id}`
                  }
                  size={24}
                  className={cn(
                    "md:group-hover:text-background md:group-hover:hover:text-info min-w-max",
                    item.isPending ? "opacity-50" : "cursor-pointer",
                  )}
                  onClick={
                    item.isPending ? undefined : () => setShowEditForm(true)
                  }
                />
                <Trash
                  data-testid={
                    item.isPending
                      ? undefined
                      : `shopping-list-item-delete-${item.id}`
                  }
                  size={24}
                  className={cn(
                    "md:group-hover:text-background md:group-hover:hover:text-error min-w-max",
                    item.isPending ? "opacity-50" : "cursor-pointer",
                  )}
                  onClick={item.isPending ? undefined : handleDeleteItem}
                />
              </div>
            </>
          )}
        </div>
      </SwipeableListItem>
    </SwipeableList>
  );
};

export default ShoppingListItem;
