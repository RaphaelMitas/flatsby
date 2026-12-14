import type { BottomSheetModal } from "@expo/ui/community/bottom-sheet";
import type { ShoppingListItem as ShoppingListItemType } from "@flatsby/validators/shopping-list";
import type { FlashListRef } from "@shopify/flash-list";
import { useCallback, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { filterableCategories } from "@flatsby/validators/group-categories";

import { useCategories } from "~/components/categories/useCategories";
import { AppKeyboardStickyView } from "~/lib/components/keyboard-sticky-view";
import { useRefreshControl } from "~/lib/components/pull-to-refresh";
import { BottomSheetPickerProvider } from "~/lib/ui/bottom-sheet-picker";
import { shoppingListMutations, trpc } from "~/utils/api";
import { holdWhileMutating, useLivePolling } from "~/utils/live-query";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { CategoryFilterPills } from "./CategoryFilter/CategoryFilterPills";
import { CategoryFilterSidebar } from "./CategoryFilter/CategoryFilterSidebar";
import { ShoppingItemDetailsSheet } from "./ShoppingItemDetailsSheet";
import ShoppingListItem from "./ShoppingListItem";
import { ShoppingListItemAddForm } from "./ShoppingListItemAddForm";
import {
  groupShoppingList,
  shoppingListItemsOptions,
} from "./ShoppingListUtils";

interface ShoppingListProps {
  groupId: number;
  shoppingListId: number;
}

type ListItem =
  | { type: "header"; title: string; id: string }
  | { type: "item"; item: ShoppingListItemType; id: string }
  | { type: "loading"; id: string }
  | { type: "empty"; id: string };

const ShoppingList = ({ groupId, shoppingListId }: ShoppingListProps) => {
  const t = useTranslations("shoppingList");
  const listRef = useRef<FlashListRef<ListItem>>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { categories, look } = useCategories("shopping");
  const detailsRef = useRef<BottomSheetModal>(null);
  const [detailsItemId, setDetailsItemId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<ShoppingListItemType | null>(null);

  const { data: shoppingListData } = useSuspenseQuery(
    trpc.shoppingList.getShoppingList.queryOptions({ groupId, shoppingListId }),
  );

  const poll = useLivePolling(
    trpc.shoppingList.pathKey(),
    shoppingListData.success,
  );

  const { data: categoryCountsData, refetch: refetchCategoryCounts } = useQuery(
    {
      ...trpc.shoppingList.getCategoryCounts.queryOptions({
        groupId,
        shoppingListId,
      }),
      staleTime: holdWhileMutating(trpc.shoppingList.pathKey()),
      refetchInterval: poll(30_000),
    },
  );

  const {
    data: itemsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchItems,
  } = useInfiniteQuery({
    ...shoppingListItemsOptions(
      groupId,
      shoppingListId,
      selectedCategory ?? undefined,
    ),
    placeholderData: keepPreviousData,
    refetchInterval: poll(5_000),
  });

  const handleRefresh = useCallback(
    () => Promise.all([refetchItems(), refetchCategoryCounts()]),
    [refetchItems, refetchCategoryCounts],
  );
  const refreshControl = useRefreshControl(handleRefresh);

  const shoppingList =
    shoppingListData.success === true
      ? shoppingListData.data.shoppingList
      : null;
  const currentMemberId = shoppingListData.success
    ? shoppingListData.data.currentMember.id
    : undefined;
  const allItems =
    itemsData?.pages
      .flatMap((page) => (page.success === true ? page.data.items : []))
      .filter(
        (item, index, self) =>
          index === self.findIndex((t) => t.id === item.id),
      ) ?? [];

  const { uncheckedSections, checkedSections } = groupShoppingList(allItems);
  const groupMembers = shoppingList?.group.groupMembers ?? [];

  const openDetails = (itemId: number) => {
    setDetailsItemId(itemId);
    detailsRef.current?.present();
  };

  const categoryCounts =
    categoryCountsData?.success === true ? categoryCountsData.data.counts : {};
  const filterCategories = filterableCategories(
    categories,
    categoryCounts,
    selectedCategory,
  ).map(look);
  const categoryTotal =
    categoryCountsData?.success === true
      ? categoryCountsData.data.total
      : undefined;

  const flashListData = useMemo((): ListItem[] => {
    const data: ListItem[] = [];

    uncheckedSections.forEach((section) => {
      data.push({
        type: "header",
        title: t(`sections.${section.key}`),
        id: `unchecked-header-${section.key}`,
      });
      section.items.forEach((item) => {
        data.push({ type: "item", item, id: `item-${item.id}` });
      });
    });

    if (checkedSections.length > 0) {
      data.push({
        type: "header",
        title: t("purchasedItems"),
        id: "purchased-items-header",
      });

      checkedSections.forEach((section, index) => {
        data.push({
          type: "header",
          title: t(`sections.${section.key}`),
          id: `checked-header-${index}-${section.key}`,
        });
        section.items.forEach((item) => {
          data.push({ type: "item", item, id: `item-${item.id}` });
        });
      });
    }

    if (isFetchingNextPage) {
      data.push({ type: "loading", id: "loading-indicator" });
    }

    if (allItems.length === 0) {
      data.push({ type: "empty", id: "empty-state" });
    }

    return data;
  }, [
    t,
    uncheckedSections,
    checkedSections,
    isFetchingNextPage,
    allItems.length,
  ]);

  const createShoppingListItemMutation = useMutation(
    shoppingListMutations.create,
  );
  const deleteShoppingListItemMutation = useMutation(
    shoppingListMutations.delete,
  );

  const handleSubmit = (values: { name: string; categoryId: string }) => {
    createShoppingListItemMutation.mutate({
      name: values.name,
      categoryId: values.categoryId,
      groupId,
      shoppingListId,
    });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  };

  const renderItem = ({ item }: { item: ListItem }) => {
    switch (item.type) {
      case "header":
        return (
          <View className="mt-6 mb-2 px-5">
            <Text className="text-muted-foreground text-sm font-medium">
              {item.title}
            </Text>
          </View>
        );

      case "item": {
        return (
          <View className="mb-2 px-4">
            <ShoppingListItem
              groupId={groupId}
              shoppingListId={shoppingListId}
              item={item.item}
              groupMembers={groupMembers}
              currentMemberId={currentMemberId}
              selectedCategory={selectedCategory}
              onOpenDetails={openDetails}
              onDelete={setDeleting}
            />
          </View>
        );
      }

      case "loading":
        return (
          <View className="py-4">
            <Text className="text-muted-foreground text-center">
              {t("loadingMoreItems")}
            </Text>
          </View>
        );

      case "empty":
        return (
          <View className="px-4 py-8">
            <Text className="text-muted-foreground text-center">
              {t("emptyList")}
            </Text>
          </View>
        );

      default:
        return null;
    }
  };

  const getItemType = (item: ListItem) => {
    return item.type;
  };

  return (
    <BottomSheetPickerProvider>
      <View className="flex-1 flex-col md:flex-row">
        <View className="hidden md:flex">
          <CategoryFilterSidebar
            categories={filterCategories}
            counts={categoryCounts}
            total={categoryTotal}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        </View>

        <View className="flex-1">
          <View className="flex md:hidden">
            <CategoryFilterPills
              categories={filterCategories}
              counts={categoryCounts}
              total={categoryTotal}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </View>

          <FlashList
            ref={listRef}
            refreshControl={refreshControl}
            maintainVisibleContentPosition={{ disabled: true }}
            className="flex-1"
            data={flashListData}
            renderItem={renderItem}
            getItemType={getItemType}
            keyExtractor={(item) => item.id}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          />
          <AppKeyboardStickyView>
            <ShoppingListItemAddForm
              onSubmit={handleSubmit}
              groupId={groupId}
            />
          </AppKeyboardStickyView>
        </View>
      </View>
      <ShoppingItemDetailsSheet
        sheetRef={detailsRef}
        item={
          detailsItemId === null
            ? undefined
            : allItems.find(
                (item) =>
                  item.id === shoppingListMutations.realId(detailsItemId),
              )
        }
        groupMembers={groupMembers}
        currentMemberId={currentMemberId}
        onDelete={setDeleting}
      />
      <DeleteConfirmationModal
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting)
            deleteShoppingListItemMutation.mutate({ id: deleting.id });
          setDeleting(null);
        }}
        itemName={deleting?.name ?? ""}
        title={t("item.deleteTitle")}
        description={t("item.deleteDescription", {
          name: deleting?.name ?? "",
        })}
      />
    </BottomSheetPickerProvider>
  );
};

export default ShoppingList;
