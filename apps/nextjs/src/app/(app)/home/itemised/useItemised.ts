"use client";

import { skipToken, useMutation, useQuery } from "@tanstack/react-query";

import { keepShownYear } from "@flatsby/api/itemisedCache";
import {
  itemisedInput,
  LIVE_GUESSES_MS,
  slidesOf,
} from "@flatsby/validators/itemised";

import { useToday } from "~/app/_components/local-clock";
import { savesNothing } from "~/hooks/use-is-saving";
import { useTRPC } from "~/trpc/react";

export function useItemised(groupId: number, refetchInterval?: number) {
  const trpc = useTRPC();
  const today = useToday();
  const { data, isPending } = useQuery({
    ...trpc.itemised.get.queryOptions(
      today ? itemisedInput(groupId) : skipToken,
    ),
    refetchInterval,
    structuralSharing: keepShownYear,
  });
  const itemised = data?.success ? data.data : null;
  return {
    isPending,
    itemised,
    slides: itemised && slidesOf(itemised),
  };
}

export function useLiveGuesses(groupId: number, paused: boolean) {
  useItemised(groupId, paused ? undefined : LIVE_GUESSES_MS);
}

export function useReportItemisedUse(groupId: number) {
  const trpc = useTRPC();
  const { mutate } = useMutation(
    trpc.itemised.reportUse.mutationOptions({ meta: savesNothing }),
  );
  return (action: "finished" | "shared") => mutate({ groupId, action });
}
