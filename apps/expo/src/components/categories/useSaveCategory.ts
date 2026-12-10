import { Alert } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { categorySaveMutation } from "@flatsby/api/categoryCache";

import { trpc } from "~/utils/api";

export function useSaveCategory(groupId: number) {
  const queryClient = useQueryClient();
  const t = useTranslations();

  return useMutation(
    trpc.category.save.mutationOptions(
      categorySaveMutation(
        queryClient,
        trpc.category.list.queryKey({ groupId }),
        {
          onFailure: (message) =>
            Alert.alert(
              t("common.error"),
              message ?? t("categorySettings.errors.saveFailed"),
            ),
        },
      ),
    ),
  );
}
