import { getCurrentGroupId } from "~/trpc/server";
import { ItemisedStory } from "./ItemisedStory";

export default async function ItemisedPage() {
  return <ItemisedStory groupId={await getCurrentGroupId()} />;
}
