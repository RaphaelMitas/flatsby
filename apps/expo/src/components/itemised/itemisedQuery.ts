import { useMutation } from "@tanstack/react-query";

import { keepShownYear } from "@flatsby/api/itemisedCache";
import { itemisedInput } from "@flatsby/validators/itemised";

import { trpc } from "~/utils/api";
import { usageEvent } from "~/utils/useRefetchStaleOnFocus";

export const itemisedOptions = (groupId: number) =>
  trpc.itemised.get.queryOptions(itemisedInput(groupId), {
    structuralSharing: keepShownYear,
  });

export function useReportItemisedUse(groupId: number) {
  const { mutate } = useMutation(
    trpc.itemised.reportUse.mutationOptions({ meta: usageEvent }),
  );
  return (action: "finished" | "shared") => mutate({ groupId, action });
}
