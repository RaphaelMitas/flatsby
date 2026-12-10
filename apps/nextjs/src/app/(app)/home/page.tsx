import {
  getCurrentGroupId,
  HydrateClient,
  prefetch,
  prefetchCategories,
  trpc,
} from "~/trpc/server";
import { HomeContent } from "./_components/home-content";

export default async function HomePage() {
  const groupId = await getCurrentGroupId();

  prefetch(trpc.group.getGroup.queryOptions({ id: groupId }));
  prefetch(trpc.shoppingList.getShoppingLists.queryOptions({ groupId }));
  await prefetchCategories(groupId);

  return (
    <HydrateClient>
      <HomeContent />
    </HydrateClient>
  );
}
