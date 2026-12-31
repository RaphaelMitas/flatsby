"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import "react-swipeable-list/dist/styles.css";

import type { ShoppingListInfiniteData } from "@flatsby/api/types";
import type {
  NamedMember,
  ShoppingListItem as ShoppingListItemData,
} from "@flatsby/validators/shopping-list";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash } from "lucide-react";
import {
  LeadingActions,
  SwipeableList,
  SwipeableListItem,
  SwipeAction,
  TrailingActions,
} from "react-swipeable-list";

import {
  patchResultQuery,
  restoreSnapshot,
  resultMutation,
} from "@flatsby/api/resultMutation";
import {
  claimShoppingListItemInCache,
  removeShoppingListItemFromCache,
  updateShoppingListItemInCache,
} from "@flatsby/api/shoppingListItemsCache";
import { shoppingListsPatches } from "@flatsby/api/shoppingListsCache";
import { cn } from "@flatsby/ui";
import { Checkbox } from "@flatsby/ui/checkbox";
import { PAGE_SIZE } from "@flatsby/validators/pagination";
import { claimedByLabel, itemClaimer } from "@flatsby/validators/shopping-list";

import { useCategories } from "~/hooks/use-categories";
import { useTRPC } from "~/trpc/react";
import { ClaimerAvatar } from "./ClaimerAvatar";
import { ShoppingItemDetailsDialog } from "./ShoppingItemDetailsDialog";
import { ShoppingListItemEditForm } from "./ShoppingListItemEditForm";
import { useShoppingListInvalidation } from "./useShoppingListInvalidation";

export interface ShoppingListItemProps {
  groupId: number;
  shoppingListId: number;
  item: ShoppingListItemData;
  groupMembers: NamedMember[];
  currentMemberId: number | undefined;
  selectedCategory: string | null;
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
  const category = useCategories("shopping").get(item.categoryId);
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

  const listsKey = trpc.shoppingList.getShoppingLists.queryKey({ groupId });

  const optimisticItems = <TInput extends { id: number }>(
    patch: (
      old: ShoppingListInfiniteData | undefined,
      input: TInput,
    ) => ShoppingListInfiniteData | undefined,
    patchLists: (
      input: TInput,
    ) => ReturnType<typeof shoppingListsPatches.itemGone>,
  ) =>
    resultMutation({
      onMutate: async (input: TInput) => {
        await queryClient.cancelQueries({ queryKey: itemsQueryKey });
        await queryClient.cancelQueries({ queryKey: listsKey });
        const snapshot = [itemsQueryKey, listsKey].map((queryKey) => ({
          queryKey,
          previous: queryClient.getQueryData<unknown>(queryKey),
        }));
        queryClient.setQueryData(itemsQueryKey, (old) => patch(old, input));
        patchResultQuery(queryClient, listsKey, patchLists(input));
        return snapshot;
      },
      rollback: restoreSnapshot(queryClient),
      onSettled: () => {
        invalidateAll();
      },
    });

  const updateShoppingListItemMutation = useMutation(
    trpc.shoppingList.updateShoppingListItem.mutationOptions(
      optimisticItems(
        updateShoppingListItemInCache,
        ({ completed, ...changed }) =>
          completed
            ? shoppingListsPatches.itemGone(item.id)
            : shoppingListsPatches.itemOpen(shoppingListId, {
                ...item,
                ...changed,
              }),
      ),
    ),
  );

  const deleteShoppingListItemMutation = useMutation(
    trpc.shoppingList.deleteShoppingListItem.mutationOptions(
      optimisticItems(
        (old, { id }: { id: number }) =>
          removeShoppingListItemFromCache(old, id),
        ({ id }) => shoppingListsPatches.itemGone(id),
      ),
    ),
  );

  const claimShoppingListItemMutation = useMutation(
    trpc.shoppingList.claimShoppingListItem.mutationOptions(
      optimisticItems(claimShoppingListItemInCache, ({ groupMemberId }) =>
        shoppingListsPatches.itemOpen(shoppingListId, {
          ...item,
          claimedByGroupMemberId: groupMemberId,
        }),
      ),
    ),
  );

  const claimer = itemClaimer(item, groupMembers, currentMemberId);
  const claimLabel = claimer ? claimedByLabel(claimer, t) : undefined;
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
    categoryId: string;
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
            "flex w-full items-center rounded-lg pr-4 transition-colors",
            showEditForm ? "bg-card border" : "bg-muted",
            !item.isPending && !showEditForm && "md:hover:bg-muted-hover",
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
                  className="cursor-pointer before:absolute before:-inset-y-6 before:-right-4 before:-left-6 before:content-[''] disabled:cursor-not-allowed disabled:opacity-100"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="flex flex-1 cursor-pointer justify-between gap-2 truncate p-3 pl-0"
              >
                <div
                  className={cn(
                    "flex-1 truncate text-left text-sm font-medium",
                    item.completed && "text-muted-foreground line-through",
                  )}
                >
                  {item.name}
                </div>
                {claimer && (
                  <ClaimerAvatar
                    data-testid={`shopping-list-item-claimed-${item.id}`}
                    role="img"
                    title={claimLabel}
                    aria-label={claimLabel}
                    claimer={claimer}
                    size="xs"
                    fallbackClassName="bg-background"
                  />
                )}
                <div
                  className={cn(
                    "line-clamp-2 flex items-center gap-2 text-xs",
                    category.classes.text,
                  )}
                >
                  <category.Icon size={20} />
                  {!claimer && <span>{category.label}</span>}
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
                    "text-muted-foreground hover:text-info min-w-max transition-colors",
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
                    "text-muted-foreground hover:text-error min-w-max transition-colors",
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
