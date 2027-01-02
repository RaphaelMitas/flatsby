import type {
  ClaimShoppingListItemInput,
  ShoppingListItem,
} from "@flatsby/validators/shopping-list";

import type { ShoppingListInfiniteData } from "./types";

const mapItems = (
  data: ShoppingListInfiniteData | undefined,
  map: (items: ShoppingListItem[], pageIndex: number) => ShoppingListItem[],
) =>
  data && {
    ...data,
    pages: data.pages.map((page, pageIndex) =>
      page.success === false
        ? page
        : {
            ...page,
            data: { ...page.data, items: map(page.data.items, pageIndex) },
          },
    ),
  };

type ItemUpdate = Pick<ShoppingListItem, "id" | "name" | "categoryId"> & {
  completed?: boolean;
  tickedAt?: Date;
};

export const updatedItem = <T extends ShoppingListItem>(
  item: T,
  { name, categoryId, completed = item.completed, tickedAt }: ItemUpdate,
) => ({
  ...item,
  name,
  categoryId,
  completed,
  completedAt: completed ? (item.completedAt ?? tickedAt ?? new Date()) : null,
  claimedByGroupMemberId: completed ? null : item.claimedByGroupMemberId,
  isPending: true,
});

export const updateShoppingListItemInCache = (
  data: ShoppingListInfiniteData | undefined,
  update: ItemUpdate,
) =>
  mapItems(data, (items) =>
    items.map((item) =>
      item.id === update.id ? updatedItem(item, update) : item,
    ),
  );

export const claimShoppingListItemInCache = (
  data: ShoppingListInfiniteData | undefined,
  { id, groupMemberId }: ClaimShoppingListItemInput,
) =>
  mapItems(data, (items) =>
    items.map((item) =>
      item.id === id
        ? { ...item, claimedByGroupMemberId: groupMemberId, isPending: true }
        : item,
    ),
  );

export const addShoppingListItemToCache = (
  data: ShoppingListInfiniteData | undefined,
  item: ShoppingListItem,
) =>
  mapItems(data, (items, pageIndex) =>
    pageIndex === 0 ? [item, ...items] : items,
  );

export const replaceShoppingListItemIdInCache = (
  data: ShoppingListInfiniteData | undefined,
  from: number,
  to: number,
) =>
  mapItems(data, (items) =>
    items.map((item) => (item.id === from ? { ...item, id: to } : item)),
  );

export const removeShoppingListItemFromCache = (
  data: ShoppingListInfiniteData | undefined,
  id: number,
) => mapItems(data, (items) => items.filter((item) => item.id !== id));
