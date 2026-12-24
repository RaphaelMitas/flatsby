import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { patchResultQuery, resultMutation } from "./resultMutation";

interface WithImage {
  image?: string | null;
}

export const avatarMutation = (
  queryClient: QueryClient,
  currentUserKey: QueryKey,
  currentUserWithGroupsKey: QueryKey,
  { onFailure }: { onFailure: (message: string | undefined) => void },
) =>
  resultMutation<{ image: string | null }, unknown>({
    onFailure,
    onSuccess: ({ image }) => {
      queryClient.setQueryData<WithImage>(
        currentUserKey,
        (user) => user && { ...user, image },
      );
      patchResultQuery<{ user?: WithImage }>(
        queryClient,
        currentUserWithGroupsKey,
        (data) =>
          data.user ? { ...data, user: { ...data.user, image } } : data,
      );
    },
    onSettled: () => void queryClient.invalidateQueries(),
  });
