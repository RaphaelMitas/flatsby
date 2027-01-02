import type {
  NamedMember,
  ShoppingListItem,
} from "@flatsby/validators/shopping-list";
import type { ShoppingOrder } from "@flatsby/validators/shopping-order";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { firstName } from "@flatsby/validators/itemised";

import Icon from "~/lib/ui/custom/icons/Icon";

export function ShopOrderNote({
  isWalkRemembered,
  learnedFrom,
  justAdded,
  groupMembers,
}: Pick<ShoppingOrder, "learnedFrom"> & {
  isWalkRemembered: boolean;
  justAdded: ShoppingListItem | undefined;
  groupMembers: NamedMember[];
}) {
  const t = useTranslations("shoppingList.order");
  const adder = groupMembers.find(
    ({ id }) => id === justAdded?.createdByGroupMemberId,
  );

  const note = () => {
    if (justAdded && adder)
      return t("justAdded", {
        name: firstName(adder.user.name),
        item: justAdded.name,
      });
    if (isWalkRemembered) return t("remembered");
    return t(learnedFrom ?? "standard");
  };

  return (
    <View className="h-10 flex-row items-center gap-2 px-5">
      <Icon name="route" size={16} color="muted-foreground" />
      <Text
        testID="shopping-list-order-note"
        numberOfLines={1}
        accessibilityLiveRegion="polite"
        className="text-muted-foreground flex-1 text-sm"
      >
        {note()}
      </Text>
    </View>
  );
}
