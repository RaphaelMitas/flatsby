import {
  getCurrentGroupId,
  HydrateClient,
  prefetchCategories,
} from "~/trpc/server";
import { CategorySettings } from "./CategorySettings";

export default async function CategorySettingsPage() {
  await prefetchCategories(await getCurrentGroupId());

  return (
    <HydrateClient>
      <CategorySettings />
    </HydrateClient>
  );
}
