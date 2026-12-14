import type {
  CategoryKind,
  ResolvedCategory,
} from "@flatsby/validators/group-categories";
import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { holdsSubcategories } from "@flatsby/validators/group-categories";

import {
  AddCategoryRow,
  CategorySettingsRow,
} from "~/components/categories/CategorySettingsRow";
import { useCategories } from "~/components/categories/useCategories";
import { SettingsSection } from "~/components/settings/SettingsSection";
import { AppScrollView } from "~/lib/components/keyboard-aware-scroll-view";
import { SafeAreaView } from "~/lib/ui/safe-area";
import { Segmented } from "~/lib/ui/segmented";

export default function CategorySettingsScreen() {
  const t = useTranslations();
  const router = useRouter();
  const [kind, setKind] = useState<CategoryKind>("shopping");
  const { categories, look, subcategoriesOf } = useCategories(kind);

  const edit = (key?: string) =>
    router.push({
      pathname: "/(tabs)/settings/group-settings/category",
      params: { kind, ...(key && { key }) },
    });

  const openGroup = (group: string) =>
    router.push({
      pathname: "/(tabs)/settings/group-settings/subcategories",
      params: { group },
    });

  const row = (category: ResolvedCategory) => {
    const isGroup = kind === "expense" && holdsSubcategories(category.key);
    return (
      <CategorySettingsRow
        key={category.key}
        testID={`category-row-${category.key}`}
        look={look(category)}
        subtitle={
          isGroup
            ? t("categorySettings.subcategories.count", {
                count: subcategoriesOf(category.key).filter(
                  ({ hidden }) => !hidden,
                ).length,
              })
            : undefined
        }
        onPress={() => (isGroup ? openGroup(category.key) : edit(category.key))}
      />
    );
  };

  const shown = categories.filter(({ hidden }) => !hidden);
  const hidden = categories.filter((category) => category.hidden);

  return (
    <SafeAreaView>
      <AppScrollView>
        <View className="px-4 pt-4">
          <Segmented
            value={kind}
            onChange={setKind}
            options={[
              {
                value: "shopping",
                label: t("categorySettings.kinds.shopping"),
                testID: "category-kind-shopping",
              },
              {
                value: "expense",
                label: t("categorySettings.kinds.expense"),
                testID: "category-kind-expense",
              },
            ]}
          />
        </View>

        <SettingsSection>
          {shown.filter(({ builtin }) => builtin).map(row)}
        </SettingsSection>

        <SettingsSection title={t("categorySettings.yours")}>
          {shown.filter(({ builtin }) => !builtin).map(row)}
          <AddCategoryRow
            kind={kind}
            categories={categories}
            title={t("categorySettings.add")}
            testID="category-add"
            onPress={() => edit()}
          />
        </SettingsSection>

        {hidden.length > 0 && (
          <SettingsSection title={t("categorySettings.hiddenSection")}>
            {hidden.map(row)}
          </SettingsSection>
        )}

        <Text className="text-muted-foreground px-4 pt-3 pb-8 text-sm">
          {t("categorySettings.builtinHint")}
        </Text>
      </AppScrollView>
    </SafeAreaView>
  );
}
