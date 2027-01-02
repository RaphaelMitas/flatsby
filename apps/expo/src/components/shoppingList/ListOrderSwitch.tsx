import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Segmented } from "~/lib/ui/segmented";
import { storedChoice } from "~/utils/stored-choice";

const listOrder = storedChoice<"newest" | "shop" | "untried">(
  "shopping-list-order",
  (saved) => (saved === "newest" || saved === "shop" ? saved : "untried"),
);

export const useListOrder = listOrder.useValue;

export function ListOrderSwitch() {
  const t = useTranslations("shoppingList.order");
  const order = useListOrder();

  return (
    <View className="px-4 pb-2">
      <Segmented
        value={order === "shop" ? "shop" : "newest"}
        onChange={listOrder.save}
        options={[
          {
            value: "newest",
            label: t("newestFirst"),
            testID: "shopping-list-order-newest",
          },
          {
            value: "shop",
            label: t("shopOrder"),
            testID: "shopping-list-order-shop",
            hasDot: order === "untried",
          },
        ]}
      />
    </View>
  );
}
