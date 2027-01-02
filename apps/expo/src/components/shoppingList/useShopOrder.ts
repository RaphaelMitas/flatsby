import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { shopStartedAt } from "@flatsby/validators/shopping-order";

import { useCategories } from "~/components/categories/useCategories";
import { trpc } from "~/utils/api";
import { holdWhileMutating } from "~/utils/live-query";
import { useNow } from "~/utils/useNow";
import { useNewSince } from "./useNewSince";

export function useShopOrder({
  groupId,
  shoppingListId,
  items,
  currentMemberId,
  isShown,
}: {
  groupId: number;
  shoppingListId: number;
  items: ShoppingListItem[];
  currentMemberId: number | undefined;
  isShown: boolean;
}) {
  const openedAt = useNow();
  const newSince = useNewSince(shoppingListId, openedAt);
  const { categories } = useCategories("shopping");
  const { data } = useQuery({
    ...trpc.shoppingList.getShoppingOrder.queryOptions({
      groupId,
      shoppingListId,
    }),
    staleTime: holdWhileMutating(trpc.shoppingList.pathKey()),
    enabled: isShown,
  });

  const shopStart = shopStartedAt(items, openedAt);
  const staysInPlace = ({ completed, completedAt }: ShoppingListItem) =>
    !completed || (completedAt !== null && completedAt >= shopStart);
  const inPlace = items.filter(staysInPlace);
  const isShopping = inPlace.some(({ completed }) => completed);

  const learned = data?.success ? data.data : undefined;
  const [held, setHeld] = useState(learned);
  if (learned && learned !== held && (!held || !isShopping)) setHeld(learned);

  const arrivedAfter = (moment: Date) => (item: ShoppingListItem) =>
    !item.completed &&
    item.createdAt > moment &&
    item.createdByGroupMemberId !== currentMemberId;
  const last = items.at(-1);

  return {
    inPlace,
    purchased: items.filter((item) => !staysInPlace(item)),
    categoryOrder: held?.categoryOrder ?? categories.map(({ key }) => key),
    learnedFrom: held?.learnedFrom ?? null,
    isNew: arrivedAfter(newSince),
    justAdded: inPlace
      .filter(arrivedAfter(openedAt))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0],
    isCutOff: last !== undefined && staysInPlace(last),
  };
}
