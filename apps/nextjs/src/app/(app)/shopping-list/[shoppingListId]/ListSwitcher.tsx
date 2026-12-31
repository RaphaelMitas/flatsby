"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, Settings, ShoppingBasket } from "lucide-react";
import { useTranslations } from "next-intl";

import { useGroupContext } from "~/app/_components/context/group-context";
import { Switcher } from "~/app/_components/switcher/Switcher";
import { SwitcherIconButton } from "~/app/_components/switcher/SwitcherIconButton";
import { useTRPC } from "~/trpc/react";
import { EditListDialog } from "../ListDialogs";

export function ListSwitcher({
  groupId,
  shoppingListId,
  name,
}: {
  groupId: number;
  shoppingListId: number;
  name: string;
}) {
  const t = useTranslations("shoppingList");
  const trpc = useTRPC();
  const router = useRouter();
  const { currentGroup } = useGroupContext();
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(
    null,
  );
  const opensMenu = useSearchParams().has("lists");
  useEffect(() => {
    if (opensMenu)
      window.history.replaceState(null, "", window.location.pathname);
  }, [opensMenu]);
  const { data } = useQuery(
    trpc.shoppingList.getShoppingLists.queryOptions({ groupId }),
  );
  const lists = data?.success ? data.data : [];
  const current = lists.find(({ id }) => id === shoppingListId);
  const itemsLeft = (count: number) => t("itemsLeft", { count });

  return (
    <div className="flex items-stretch gap-3">
      <Switcher
        testId="shopping-list-switcher"
        defaultOpen={opensMenu}
        icon={ShoppingBasket}
        title={current?.name ?? name}
        subtitle={
          current
            ? `${itemsLeft(current.uncheckedItemLength)} · ${t("switcher.listCount", { count: lists.length })}`
            : ""
        }
        menuTitle={t("switcher.title")}
        caption={currentGroup?.name}
        items={lists.map((list) => ({
          id: list.id,
          title: list.name,
          subtitle: itemsLeft(list.uncheckedItemLength),
          more: {
            label: t("switcher.moreFor", { name: list.name }),
            onSelect: () => setEditing({ id: list.id, name: list.name }),
          },
        }))}
        selectedId={shoppingListId}
        onSelect={(list) => {
          if (list.id !== shoppingListId)
            router.push(`/shopping-list/${list.id}`);
        }}
        actions={[
          {
            testId: "shopping-list-switcher-new",
            icon: Plus,
            title: t("switcher.newList"),
            onSelect: () => router.push("/shopping-list/new"),
          },
        ]}
      />
      <SwitcherIconButton
        testId="shopping-list-settings"
        icon={Settings}
        label={t("switcher.editTitle")}
        onClick={() =>
          setEditing({ id: shoppingListId, name: current?.name ?? name })
        }
      />
      <EditListDialog
        groupId={groupId}
        list={editing}
        isOpenList={editing?.id === shoppingListId}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />
    </div>
  );
}
