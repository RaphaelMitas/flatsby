import {
  deviceTimeZone,
  listWindow,
  localDate,
} from "@flatsby/validators/calendar";

import { calendarRangeOptions } from "~/components/calendar/calendarRangeOptions";
import { itemisedOptions } from "~/components/itemised/itemisedQuery";
import { queryClient, trpc } from "~/utils/api";

export function prefetchHome(groupId: number, selectedListId: number | null) {
  const today = localDate();
  const lists = queryClient.getQueryData(
    trpc.shoppingList.getShoppingLists.queryKey({ groupId }),
  );
  const shoppingListId =
    selectedListId ?? (lists?.success ? lists.data[0]?.id : undefined);

  void queryClient.prefetchQuery(trpc.group.getUserGroups.queryOptions());
  void queryClient.prefetchQuery(trpc.user.getCurrentUser.queryOptions());
  void queryClient.prefetchQuery(
    trpc.group.getGroup.queryOptions({ id: groupId }),
  );
  void queryClient.prefetchQuery(
    calendarRangeOptions(groupId, listWindow(today, today)),
  );
  void queryClient.prefetchQuery(
    trpc.shoppingList.getShoppingLists.queryOptions({ groupId }),
  );
  void queryClient.prefetchQuery(
    trpc.stats.getHomePace.queryOptions({
      groupId,
      timeZone: deviceTimeZone(),
    }),
  );
  void queryClient.prefetchQuery(itemisedOptions(groupId));
  if (shoppingListId) {
    void queryClient.prefetchQuery(
      trpc.shoppingList.getCategoryCounts.queryOptions({
        groupId,
        shoppingListId,
      }),
    );
  }
}
