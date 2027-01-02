import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import type { Href } from "expo-router";
import superjson from "superjson";

import { PAGE_SIZE } from "@flatsby/validators/pagination";
import { itemsByCategory } from "@flatsby/validators/shopping-order";

import { trpc } from "~/utils/api";
import { holdWhileMutating } from "~/utils/live-query";

type SectionKey = "today" | "last7Days" | "older";

interface GroupedSection {
  key: SectionKey;
  items: ShoppingListItem[];
}

const splitItemsByCompletion = (items: ShoppingListItem[]) => {
  const splitIndex = items.findIndex(
    (item) => !item.isPending && item.completed,
  );
  return {
    uncheckedItems: splitIndex === -1 ? items : items.slice(0, splitIndex),
    checkedItems: splitIndex === -1 ? [] : items.slice(splitIndex),
  };
};

const groupItemsByDate = (
  items: ShoppingListItem[],
  dateField: "completedAt" | "createdAt",
): GroupedSection[] => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const last7Days = new Date();
  last7Days.setHours(0, 0, 0, 0);
  last7Days.setDate(last7Days.getDate() - 7);

  const todayIndex = items.findIndex((item) => {
    const dateValue = item[dateField];
    return dateValue && new Date(dateValue).getTime() < startOfToday.getTime();
  });
  const last7DaysIndex = items.findIndex((item) => {
    const dateValue = item[dateField];
    return dateValue && new Date(dateValue).getTime() < last7Days.getTime();
  });

  const sections: GroupedSection[] = [];

  const todayItems = todayIndex === -1 ? items : items.slice(0, todayIndex);
  if (todayItems.length > 0) {
    sections.push({ key: "today", items: todayItems });
  }

  const last7DaysItems =
    todayIndex === -1
      ? []
      : items.slice(
          todayIndex,
          last7DaysIndex === -1 ? undefined : last7DaysIndex,
        );
  if (last7DaysItems.length > 0) {
    sections.push({ key: "last7Days", items: last7DaysItems });
  }

  const olderItems = last7DaysIndex === -1 ? [] : items.slice(last7DaysIndex);
  if (olderItems.length > 0) {
    sections.push({ key: "older", items: olderItems });
  }

  return sections;
};

export const shoppingListItemsOptions = (
  groupId: number,
  shoppingListId: number,
  categoryId?: string,
) =>
  trpc.shoppingList.getShoppingListItems.infiniteQueryOptions(
    {
      groupId,
      shoppingListId,
      limit: PAGE_SIZE.shoppingListItems,
      categoryId,
    },
    {
      getNextPageParam: (lastPage) =>
        lastPage.success === true ? lastPage.data.nextCursor : null,
      staleTime: holdWhileMutating(trpc.shoppingList.pathKey()),
      structuralSharing: (previous, next) =>
        superjson.stringify(previous) === superjson.stringify(next)
          ? previous
          : next,
    },
  );

export type ListRow =
  | {
      type: "header";
      title: "purchasedItems" | `sections.${SectionKey}`;
      id: string;
    }
  | { type: "item"; item: ShoppingListItem; id: string }
  | {
      type: "routeStop";
      categoryId: string;
      isDone: boolean;
      isFirst: boolean;
      isLast: boolean;
      id: string;
    }
  | {
      type: "onRoute";
      item: ShoppingListItem;
      isNew: boolean;
      isLastStop: boolean;
      id: string;
    };

const rowsByDate = (sections: GroupedSection[], idPrefix: string): ListRow[] =>
  sections.flatMap(({ key, items }) => [
    { type: "header", title: `sections.${key}`, id: `${idPrefix}-${key}` },
    ...items.map((item): ListRow => ({
      type: "item",
      item,
      id: `item-${item.id}`,
    })),
  ]);

const purchasedRows = (items: ShoppingListItem[]): ListRow[] =>
  items.length === 0
    ? []
    : [
        { type: "header", title: "purchasedItems", id: "purchased-header" },
        ...rowsByDate(groupItemsByDate(items, "completedAt"), "purchased"),
      ];

export const newestFirstRows = (items: ShoppingListItem[]) => {
  const { uncheckedItems, checkedItems } = splitItemsByCompletion(items);
  return [
    ...rowsByDate(groupItemsByDate(uncheckedItems, "createdAt"), "open"),
    ...purchasedRows(checkedItems),
  ];
};

export const shopOrderRows = ({
  inPlace,
  purchased,
  categoryOrder,
  isNew,
}: {
  inPlace: ShoppingListItem[];
  purchased: ShoppingListItem[];
  categoryOrder: readonly string[];
  isNew: (item: ShoppingListItem) => boolean;
}): ListRow[] => [
  ...itemsByCategory(inPlace, categoryOrder).flatMap(
    ({ categoryId, items }, index, stops): ListRow[] => {
      const isLast = index === stops.length - 1;
      return [
        {
          type: "routeStop",
          categoryId,
          isDone: items.every(({ completed }) => completed),
          isFirst: index === 0,
          isLast,
          id: `stop-${categoryId}`,
        },
        ...items.map((item): ListRow => ({
          type: "onRoute",
          item,
          isNew: isNew(item),
          isLastStop: isLast,
          id: `item-${item.id}`,
        })),
      ];
    },
  ),
  ...purchasedRows(purchased),
];

export const editItemHref = (
  item: Pick<ShoppingListItem, "id" | "name" | "categoryId" | "completed">,
) =>
  ({
    pathname: "/shoppingList/edit-item",
    params: {
      itemId: item.id.toString(),
      name: item.name,
      categoryId: item.categoryId,
      completed: item.completed.toString(),
    },
  }) satisfies Href;
