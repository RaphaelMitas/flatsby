import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  shopStartedAt,
  teachesOrder,
  ticksOf,
} from "@flatsby/validators/shopping-order";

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
  isFiltered,
}: {
  groupId: number;
  shoppingListId: number;
  items: ShoppingListItem[];
  currentMemberId: number | undefined;
  isFiltered: boolean;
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
  });

  const shopStart = shopStartedAt(items, openedAt);
  const staysInPlace = ({ completed, completedAt }: ShoppingListItem) =>
    !completed || (completedAt !== null && completedAt >= shopStart);
  const inPlace = items.filter(staysInPlace);
  const ticks = ticksOf(inPlace);

  const learned = data?.success ? data.data : undefined;
  const [held, setHeld] = useState(learned);
  const mayMove = held
    ? ticks.length === 0
    : ticks.every(({ completedAt }) => completedAt <= openedAt);
  if (learned && learned !== held && mayMove && !isFiltered) setHeld(learned);

  const isByOthers = (memberId: number | null) =>
    memberId !== null && memberId !== currentMemberId;
  const arrivedAfter = (moment: Date) => (item: ShoppingListItem) =>
    !item.completed &&
    item.createdAt > moment &&
    isByOthers(item.createdByGroupMemberId);

  return {
    inPlace,
    purchased: items.filter((item) => !staysInPlace(item)),
    categoryOrder: held?.categoryOrder ?? categories.map(({ key }) => key),
    learnedFrom: held?.learnedFrom ?? null,
    isNew: arrivedAfter(newSince),
    justAdded: items.find(arrivedAfter(openedAt)),
    isWalkRemembered:
      ticks.length === inPlace.length &&
      teachesOrder(
        ticks.filter((tick) => !isByOthers(tick.completedByGroupMemberId)),
      ),
  };
}
