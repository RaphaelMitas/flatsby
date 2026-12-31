import type { OpenItem } from "@flatsby/validators/home-sentences";
import type { QueryClient, QueryKey } from "@tanstack/react-query";

import type { OptimisticOptions } from "./resultMutation";
import type { ShoppingListSummary } from "./types";
import { optimisticMutation } from "./resultMutation";

type ListsPatch = (lists: ShoppingListSummary[]) => ShoppingListSummary[];

const withOpenItems = (
  list: ShoppingListSummary,
  openItems: OpenItem[],
): ShoppingListSummary => ({
  ...list,
  openItems,
  uncheckedItemLength: openItems.length,
});

export const shoppingListsPatches = {
  added:
    ({ id, name }: { id: number; name: string }): ListsPatch =>
    (lists) => [
      ...lists.filter((list) => list.id !== id),
      {
        id,
        name,
        uncheckedItemLength: 0,
        openItems: [],
        description: null,
        icon: null,
      },
    ],
  rename:
    ({
      shoppingListId,
      name,
    }: {
      shoppingListId: number;
      name: string;
    }): ListsPatch =>
    (lists) =>
      lists.map((list) =>
        list.id === shoppingListId ? { ...list, name } : list,
      ),
  remove:
    ({ shoppingListId }: { shoppingListId: number }): ListsPatch =>
    (lists) =>
      lists.filter((list) => list.id !== shoppingListId),
  itemOpen:
    (shoppingListId: number, item: OpenItem): ListsPatch =>
    (lists) =>
      lists.map((list) =>
        list.id === shoppingListId
          ? withOpenItems(
              list,
              list.openItems.some(({ id }) => id === item.id)
                ? list.openItems.map((old) => (old.id === item.id ? item : old))
                : [item, ...list.openItems],
            )
          : list,
      ),
  itemGone:
    (id: number): ListsPatch =>
    (lists) =>
      lists.map((list) =>
        withOpenItems(
          list,
          list.openItems.filter((item) => item.id !== id),
        ),
      ),
};

export const shoppingListsMutation = <TData, TInput>(
  queryClient: QueryClient,
  listsKey: QueryKey,
  patchFor: (input: TInput) => ListsPatch,
  options: OptimisticOptions<TData, TInput>,
) =>
  optimisticMutation<TData, TInput, ShoppingListSummary[]>(
    queryClient,
    listsKey,
    patchFor,
    options,
  );
