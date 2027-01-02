import { DEFAULT_TIME_ZONE } from "@flatsby/validators/calendar";

import {
  caller,
  getCurrentGroupId,
  getCurrentUserWithGroups,
  getQueryClient,
  HydrateClient,
  prefetch,
  prefetchCategories,
  trpc,
} from "~/trpc/server";
import ShoppingList from "./ShoppingList";

interface ShoppingListDetailPageProps {
  params: Promise<{ shoppingListId: string }>;
}

export default async function ShoppingListDetailPage({
  params,
}: ShoppingListDetailPageProps) {
  const { shoppingListId: shoppingListIdStr } = await params;
  const shoppingListId = parseInt(shoppingListIdStr, 10);

  const groupId = await getCurrentGroupId();
  const userWithGroups = await getCurrentUserWithGroups();
  const rendered = Promise.all([
    prefetchCategories(groupId),
    getQueryClient().prefetchQuery(
      trpc.shoppingList.getShoppingListByCategory.queryOptions({
        groupId,
        shoppingListId,
        timeZone: DEFAULT_TIME_ZONE,
      }),
    ),
  ]);

  prefetch(
    trpc.shoppingList.getShoppingList.queryOptions({
      groupId,
      shoppingListId,
    }),
  );
  const currentShoppingListId = userWithGroups.success
    ? userWithGroups.data.user?.lastShoppingListUsed?.id
    : undefined;
  if (currentShoppingListId !== shoppingListId) {
    try {
      await caller.shoppingList.updateLastUsed({
        groupId,
        shoppingListId,
      });
      await getQueryClient().refetchQueries({
        queryKey: trpc.user.getCurrentUserWithGroups.queryKey(),
      });
    } catch (error) {
      console.error(error);
    }
  }

  await rendered;

  return (
    <HydrateClient>
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden pt-2 md:pt-4">
        <ShoppingList shoppingListId={shoppingListId} />
      </div>
    </HydrateClient>
  );
}
