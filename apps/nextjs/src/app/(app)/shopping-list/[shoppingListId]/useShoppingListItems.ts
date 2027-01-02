import type {
  ShoppingListItem,
  UpdateShoppingListItemInput,
} from "@flatsby/validators/shopping-list";
import type { ShoppingListByCategory } from "@flatsby/validators/shopping-order";
import type { Mutation, MutationObserverOptions } from "@tanstack/react-query";
import {
  MutationObserver,
  onlineManager,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import {
  failureOf,
  patchResultQuery,
  resultMutation,
  temporaryId,
} from "@flatsby/api/resultMutation";
import { updatedItem } from "@flatsby/api/shoppingListItemsCache";
import { MAX_UNANSWERED_RETRIES, wasRefused } from "@flatsby/api/trpcFailure";
import { toast } from "@flatsby/ui/toast";
import { DEFAULT_TIME_ZONE } from "@flatsby/validators/calendar";

import { useTimeZone } from "~/app/_components/local-clock";
import { useTRPC } from "~/trpc/react";

type Patch = (list: ShoppingListByCategory) => ShoppingListByCategory;

export function useShoppingListItems(
  place: { groupId: number; shoppingListId: number },
  currentMemberId: number,
  onAdded: (items: ShoppingListItem[]) => void,
  onAddFailed: (names: string[]) => void,
) {
  const t = useTranslations();
  const { shoppingList } = useTRPC();
  const queryClient = useQueryClient();
  const timeZone = useTimeZone();
  const listOptions = shoppingList.getShoppingListByCategory.queryOptions({
    ...place,
    timeZone,
  });
  const { queryKey } = listOptions;
  const query = useQuery(listOptions);
  const prefetchedKey = shoppingList.getShoppingListByCategory.queryKey({
    ...place,
    timeZone: DEFAULT_TIME_ZONE,
  });
  const answer = query.data ?? queryClient.getQueryData(prefetchedKey);

  const isOurs = ({ options }: Mutation) =>
    options.meta?.shoppingListId === place.shoppingListId;
  const pending = useMutationState({
    filters: { predicate: isOurs, status: "pending" },
    select: ({ state }: Mutation<unknown, Error, unknown, Patch>) =>
      state.context,
  });
  const confirmed = answer?.success ? answer.data : undefined;

  const start = <TData, TError, TInput>(
    options: MutationObserverOptions<TData, TError, TInput, Patch>,
    input: TInput,
  ) => {
    const observer = new MutationObserver(queryClient, options);
    observer
      .mutate(input)
      .catch(() => undefined)
      .finally(observer.reset);
  };

  const optimistic = <TData>(
    name: string,
    patch: Patch,
    {
      confirm = () => patch,
      onFailed,
    }: { confirm?: (data: TData) => Patch; onFailed?: () => void } = {},
  ) => {
    const { onSuccess, ...handlers } = resultMutation<TData, unknown, Patch>({
      onMutate: () => patch,
      onSuccess: (saved) =>
        patchResultQuery(queryClient, queryKey, confirm(saved)),
      onFailure: (message) => {
        toast.error(t("shoppingList.item.saveFailed", { name }), {
          description: message,
        });
        onFailed?.();
      },
    });
    return {
      ...handlers,
      onSuccess: async (...answer: Parameters<typeof onSuccess>) => {
        await queryClient.cancelQueries({ queryKey });
        onSuccess(...answer);
      },
      onSettled: () => {
        if (queryClient.isMutating({ predicate: isOurs }) === 1)
          void queryClient.invalidateQueries(shoppingList.pathFilter());
      },
      meta: { shoppingListId: place.shoppingListId },
    };
  };

  const onItem = (
    { id, name }: ShoppingListItem,
    patch: <T extends ShoppingListItem>(item: T) => T[],
  ) => {
    const patched = <T extends ShoppingListItem>(item: T) =>
      item.id === id ? patch(item) : [item];
    return {
      ...optimistic<number>(name, (list) => ({
        ...list,
        items: list.items.flatMap(patched),
        bought: list.bought.flatMap(patched),
      })),
      scope: { id: `shopping-item-${id}` },
      retry: (failureCount: number, error: unknown) =>
        !wasRefused(error) &&
        (failureCount < MAX_UNANSWERED_RETRIES || !onlineManager.isOnline()),
    };
  };

  return {
    list:
      confirmed &&
      pending.reduce((list, patch) => patch?.(list) ?? list, confirmed),
    failure: failureOf(query, t("errors.unexpected")),
    refetch: query.refetch,
    changes: {
      add: (names: string[], categoryId: string) => {
        const withItems =
          (added: ShoppingListItem[]): Patch =>
          (list) => ({ ...list, items: [...list.items, ...added] });
        const added = names.map((name, index) => ({
          id: temporaryId() - index,
          name,
          categoryId,
          createdAt: new Date(Date.now() + index),
          completed: false,
          createdByGroupMemberId: currentMemberId,
          completedByGroupMemberId: null,
          completedAt: null,
          claimedByGroupMemberId: null,
        }));
        start(
          shoppingList.addShoppingThings.mutationOptions(
            optimistic(names.join(", "), withItems(added), {
              confirm: (saved: ShoppingListItem[]) => {
                onAdded(saved);
                return withItems(saved);
              },
              onFailed: () => onAddFailed(names),
            }),
          ),
          { ...place, names, categoryId },
        );
      },
      update: (
        item: ShoppingListItem,
        change: Partial<UpdateShoppingListItemInput>,
      ) => {
        const { id, name, categoryId } = item;
        const input = { id, name, categoryId, ...change };
        start(
          shoppingList.updateShoppingListItem.mutationOptions(
            onItem(item, (shown) => [updatedItem(shown, input)]),
          ),
          input,
        );
      },
      claim: (item: ShoppingListItem, groupMemberId: number | null) =>
        start(
          shoppingList.claimShoppingListItem.mutationOptions(
            onItem(item, (shown) => [
              { ...shown, claimedByGroupMemberId: groupMemberId },
            ]),
          ),
          { id: item.id, groupMemberId },
        ),
      remove: (item: ShoppingListItem, purchasesUntil?: Date) => {
        const { onSuccess, ...removal } = onItem(item, () => []);
        start(
          shoppingList.deleteShoppingListItem.mutationOptions({
            ...removal,
            onSuccess: (result, input, context) =>
              onSuccess(
                !result.success && result.error.type === "NotFoundError"
                  ? { success: true, data: item.id }
                  : result,
                input,
                context,
              ),
          }),
          { id: item.id, purchasesUntil },
        );
      },
    },
  };
}

export type ShoppingListChanges = ReturnType<
  typeof useShoppingListItems
>["changes"];
