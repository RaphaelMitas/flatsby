import { View } from "react-native";
import { useTranslations } from "use-intl";

export function NewDot({ testID }: { testID?: string }) {
  const t = useTranslations("common");

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={t("new")}
      className="bg-info h-2 w-2 rounded-full"
    />
  );
}
