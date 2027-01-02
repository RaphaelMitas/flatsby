import type { ViewProps } from "react-native";
import { View } from "react-native";

export const NewDot = (props: ViewProps) => (
  <View className="bg-info h-2 w-2 rounded-full" {...props} />
);
