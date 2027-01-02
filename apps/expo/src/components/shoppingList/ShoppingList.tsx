import type { BottomSheetModal } from "@expo/ui/community/bottom-sheet";
import type { ShoppingListItem as ShoppingListItemType } from "@flatsby/validators/shopping-list";
import type { FlashListRef } from "@shopify/flash-list";
import { useCallback, useEffect, useRef, useState } from "react";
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

import type { ListRow } from "./ShoppingListUtils";
import { useCategories } from "~/components/categories/useCategories";
import { AppKeyboardStickyView } from "~/lib/components/keyboard-sticky-view";
import { useRefreshControl } from "~/lib/components/pull-to-refresh";
import { BottomSheetPickerProvider } from "~/lib/ui/bottom-sheet-picker";
import { shoppingListMutations, trpc } from "~/utils/api";
import { holdWhileMutating, useLivePolling } from "~/utils/live-query";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { CategoryFilterPills } from "./CategoryFilter/CategoryFilterPills";
import { CategoryFilterSidebar } from "./CategoryFilter/CategoryFilterSidebar";
import { OnRoute, RouteStop } from "./CategoryRoute";
import { ListOrderSwitch, useListOrder } from "./ListOrderSwitch";
import { ShopOrderNote } from "./ShopOrderNote";
import { ShoppingItemDetailsSheet } from "./ShoppingItemDetailsSheet";
import ShoppingListItem from "./ShoppingListItem";
import { ShoppingListItemAddForm } from "./ShoppingListItemAddForm";
import {
  newestFirstRows,
  shopOrderRows,
  shoppingListItemsOptions,
} from "./ShoppingListUtils";
import { useShopOrder } from "./useShopOrder";

interface ShoppingListProps {
  groupId: number;
  shoppingListId: number;
}

type ListItem =
  ListRow | { type: "loading"; id: string } | { type: "empty"; id: string };

const ShoppingList = ({ groupId, shoppingListId }: ShoppingListProps) => {
  const t = useTranslations("shoppingList");
  const listRef = useRef<FlashListRef<ListItem>>(null);
  const { categories, look, get } = useCategories("shopping");
  const isShopOrder = useListOrder() === "shop";
  const [filteredCategory, setSelectedCategory] = useState<string | null>(null);
  const selectedCategory = isShopOrder ? null : filteredCategory;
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
      enabled: !isShopOrder,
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

  const groupMembers = shoppingList?.group.groupMembers ?? [];
  const shop = useShopOrder({
    groupId,
    shoppingListId,
    items: allItems,
    currentMemberId,
    isShown: isShopOrder,
  });

  const isShopCutOff =
    isShopOrder && shop.isCutOff && hasNextPage && !isFetchingNextPage;
  useEffect(() => {
    if (isShopCutOff) void fetchNextPage();
  }, [isShopCutOff, fetchNextPage]);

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

  const flashListData: ListItem[] = [
    ...(isShopOrder ? shopOrderRows(shop) : newestFirstRows(allItems)),
    ...(isFetchingNextPage
      ? [{ type: "loading", id: "loading-indicator" } as const]
      : []),
    ...(allItems.length === 0
      ? [{ type: "empty", id: "empty-state" } as const]
      : []),
  ];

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
    if (!isShopOrder)
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  };

  const renderShoppingItem = (
    item: ShoppingListItemType,
    shopRow?: { isNew: boolean },
  ) => (
    <ShoppingListItem
      groupId={groupId}
      shoppingListId={shoppingListId}
      item={item}
      groupMembers={groupMembers}
      currentMemberId={currentMemberId}
      selectedCategory={selectedCategory}
      shopRow={shopRow}
      onOpenDetails={openDetails}
      onDelete={setDeleting}
    />
  );

  const renderItem = ({ item }: { item: ListItem }) => {
    switch (item.type) {
      case "header":
        return (
          <View className="mt-6 mb-2 px-5">
            <Text className="text-muted-foreground text-sm font-medium">
              {t(item.title)}
            </Text>
          </View>
        );

      case "item":
        return (
          <View className="mb-2 px-4">{renderShoppingItem(item.item)}</View>
        );

      case "routeStop":
        return <RouteStop {...item} category={get(item.categoryId)} />;

      case "onRoute":
        return (
          <OnRoute isLastStop={item.isLastStop}>
            {renderShoppingItem(item.item, { isNew: item.isNew })}
          </OnRoute>
        );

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
      <ListOrderSwitch />
      <View className="flex-1 flex-col md:flex-row">
        {!isShopOrder && (
          <View className="hidden md:flex">
            <CategoryFilterSidebar
              categories={filterCategories}
              counts={categoryCounts}
              total={categoryTotal}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </View>
        )}

        <View className="flex-1">
          {isShopOrder ? (
            <ShopOrderNote {...shop} groupMembers={groupMembers} />
          ) : (
            <View className="flex md:hidden">
              <CategoryFilterPills
                categories={filterCategories}
                counts={categoryCounts}
                total={categoryTotal}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            </View>
          )}

          <FlashList
            key={isShopOrder ? "shop" : "newest"}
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
