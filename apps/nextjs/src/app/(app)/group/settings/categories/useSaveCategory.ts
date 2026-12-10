"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { categorySaveMutation } from "@flatsby/api/categoryCache";
import { toast } from "@flatsby/ui/toast";

import { useTRPC } from "~/trpc/react";

export function useSaveCategory(groupId: number) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const t = useTranslations();

  return useMutation(
    trpc.category.save.mutationOptions(
      categorySaveMutation(
        queryClient,
        trpc.category.list.queryKey({ groupId }),
        {
          onFailure: (message) =>
            toast.error(message ?? t("categorySettings.errors.saveFailed")),
        },
      ),
    ),
  );
}
