import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { PAGE_SIZE } from "@flatsby/validators/pagination";

import { useTRPC } from "~/trpc/react";

export function useShoppingListInvalidation(
  groupId: number,
  shoppingListId: number,
) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const invalidateItems = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: trpc.shoppingList.getShoppingListItems.infiniteQueryKey({
        groupId,
        shoppingListId,
        limit: PAGE_SIZE.shoppingListItems,
      }),
    });
  }, [queryClient, trpc, groupId, shoppingListId]);

  const invalidateCategoryCounts = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: trpc.shoppingList.getCategoryCounts.queryKey({
        groupId,
        shoppingListId,
      }),
    });
  }, [queryClient, trpc, groupId, shoppingListId]);

  const invalidateAll = useCallback(() => {
    void invalidateItems();
    void invalidateCategoryCounts();
    void queryClient.invalidateQueries(
      trpc.shoppingList.suggestItems.pathFilter(),
    );
    void queryClient.invalidateQueries({
      ...trpc.shoppingList.getShoppingLists.queryFilter({ groupId }),
      refetchType: "all",
    });
  }, [queryClient, trpc, groupId, invalidateItems, invalidateCategoryCounts]);

  return {
    invalidateItems,
    invalidateCategoryCounts,
    invalidateAll,
  };
}
