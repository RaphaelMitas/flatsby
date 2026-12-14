"use client";

import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

interface Group {
  id: number;
  name: string;
  profilePicture?: string | null;
}

interface ShoppingList {
  id: number;
  name: string;
  icon?: string | null;
  description?: string | null;
  createdAt: Date;
}

type GroupWithMemberCount = Group & { memberCount: number };

interface GroupContextValue {
  currentGroup: GroupWithMemberCount | null;
  currentShoppingList: ShoppingList | null;
  groups: GroupWithMemberCount[];

  hasGroups: boolean;
  hasCurrentGroup: boolean;

  switchGroup: (groupId: number) => Promise<void>;
  switchShoppingList: (shoppingListId: number | null) => Promise<void>;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export function GroupContextProvider({ children }: { children: ReactNode }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const { data: userWithGroups } = useQuery(
    trpc.user.getCurrentUserWithGroups.queryOptions(),
  );

  const updateLastUsed = useMutation(
    trpc.shoppingList.updateLastUsed.mutationOptions({
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: trpc.user.getCurrentUserWithGroups.queryKey(),
        });
      },
    }),
  );

  const groups = useMemo(() => {
    if (!userWithGroups?.success) return [];
    return userWithGroups.data.groups;
  }, [userWithGroups]);

  const currentGroup = useMemo(() => {
    if (!userWithGroups?.success) return null;
    const lastGroupUsedId = userWithGroups.data.user?.lastGroupUsed?.id;
    return groups.find(({ id }) => id === lastGroupUsedId) ?? null;
  }, [userWithGroups, groups]);

  const currentShoppingList = useMemo(() => {
    if (!userWithGroups?.success) return null;
    return userWithGroups.data.user?.lastShoppingListUsed ?? null;
  }, [userWithGroups]);

  const switchGroup = useCallback(
    async (groupId: number) => {
      if (currentGroup?.id === groupId) return;

      await updateLastUsed.mutateAsync({
        groupId,
        shoppingListId: null,
      });

      void queryClient.invalidateQueries({
        queryKey: trpc.shoppingList.getShoppingLists.queryKey({ groupId }),
      });
      void queryClient.invalidateQueries({
        queryKey: trpc.expense.getGroupExpenses.queryKey({ groupId }),
      });
    },
    [updateLastUsed, queryClient, trpc, currentGroup],
  );

  const switchShoppingList = useCallback(
    async (shoppingListId: number | null) => {
      if (!currentGroup) return;
      if (currentShoppingList?.id === shoppingListId) return;

      await updateLastUsed.mutateAsync({
        groupId: currentGroup.id,
        shoppingListId,
      });
    },
    [updateLastUsed, currentGroup, currentShoppingList],
  );

  const value = useMemo<GroupContextValue>(
    () => ({
      currentGroup,
      currentShoppingList,
      groups,
      hasGroups: groups.length > 0,
      hasCurrentGroup: currentGroup !== null,
      switchGroup,
      switchShoppingList,
    }),
    [
      currentGroup,
      currentShoppingList,
      groups,
      switchGroup,
      switchShoppingList,
    ],
  );

  return (
    <GroupContext.Provider value={value}>{children}</GroupContext.Provider>
  );
}

export function useGroupContext() {
  const context = useContext(GroupContext);
  if (!context) {
    throw new Error(
      "useGroupContext must be used within a GroupContextProvider",
    );
  }
  return context;
}
