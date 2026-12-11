import { PAGE_SIZE } from "@flatsby/validators/pagination";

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
  const categories = prefetchCategories(groupId);

  prefetch(
    trpc.shoppingList.getShoppingList.queryOptions({
      groupId,
      shoppingListId,
    }),
  );
  prefetch(
    trpc.shoppingList.getShoppingListItems.infiniteQueryOptions(
      {
        groupId,
        shoppingListId,
        limit: PAGE_SIZE.shoppingListItems,
      },
      {
        getNextPageParam: (lastPage) =>
          lastPage.success === true ? lastPage.data.nextCursor : null,
      },
    ),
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

  await categories;

  return (
    <HydrateClient>
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden pt-4">
        <ShoppingList shoppingListId={shoppingListId} />
      </div>
    </HydrateClient>
  );
}
