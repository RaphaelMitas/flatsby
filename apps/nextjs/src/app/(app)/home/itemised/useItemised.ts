"use client";

import {
  skipToken,
  useIsMutating,
  useMutation,
  useQuery,
} from "@tanstack/react-query";

import { keepShownYear } from "@flatsby/api/itemisedCache";
import { deviceTimeZone } from "@flatsby/validators/calendar";
import { LIVE_GUESSES_MS, slidesOf } from "@flatsby/validators/itemised";

import { useToday } from "~/app/_components/local-clock";
import { useTRPC } from "~/trpc/react";

export const itemisedInput = (groupId: number) => ({
  groupId,
  timeZone: deviceTimeZone(),
});

export function useItemised(groupId: number, refetchInterval?: number) {
  const trpc = useTRPC();
  const today = useToday();
  const { data } = useQuery({
    ...trpc.itemised.get.queryOptions(
      today ? itemisedInput(groupId) : skipToken,
    ),
    refetchInterval,
    structuralSharing: keepShownYear,
  });
  const itemised = data?.success ? data.data : null;
  return {
    loaded: data !== undefined,
    itemised,
    slides: itemised && slidesOf(itemised),
  };
}

export function useLiveGuesses(groupId: number) {
  const settled = useIsMutating() === 0;
  useItemised(groupId, settled ? LIVE_GUESSES_MS : undefined);
}

export function useReportItemisedUse(groupId: number) {
  const trpc = useTRPC();
  const { mutate } = useMutation(trpc.itemised.reportUse.mutationOptions());
  return (action: "finished" | "shared") => mutate({ groupId, action });
}
