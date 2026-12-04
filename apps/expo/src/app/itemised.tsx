import { View } from "react-native";
import { StatusBar } from "expo-status-bar";

import { GroupGate } from "~/components/GroupGate";
import { ItemisedStory } from "~/components/itemised/ItemisedStory";
import { DarkTheme } from "~/lib/ui/theme";

export default function ItemisedRoute() {
  return (
    <DarkTheme>
      <StatusBar style="light" />
      <View className="bg-background flex-1">
        <GroupGate>{(group) => <ItemisedStory group={group} />}</GroupGate>
      </View>
    </DarkTheme>
  );
}
