import type {
  CategoryKind,
  ResolvedCategory,
} from "@flatsby/validators/group-categories";
import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import {
  isCustomCategoryLimitReached,
  MAX_VISIBLE_CUSTOM_CATEGORIES,
} from "@flatsby/validators/group-categories";

import { useCategories } from "~/components/categories/useCategories";
import { SettingsItem } from "~/components/settings/SettingsItem";
import { SettingsSection } from "~/components/settings/SettingsSection";
import { AppScrollView } from "~/lib/components/keyboard-aware-scroll-view";
import { SafeAreaView } from "~/lib/ui/safe-area";
import { Segmented } from "~/lib/ui/segmented";

export default function CategorySettingsScreen() {
  const t = useTranslations();
  const router = useRouter();
  const [kind, setKind] = useState<CategoryKind>("shopping");
  const { isLoaded, categories, look } = useCategories(kind);

  const edit = (key?: string) => {
    if (!isLoaded) return;
    router.push({
      pathname: "/(tabs)/settings/group-settings/category",
      params: { kind, ...(key && { key }) },
    });
  };

  const row = (category: ResolvedCategory) => {
    const { label, iconName, color, bgColor } = look(category);
    return (
      <SettingsItem
        key={category.key}
        testID={`category-row-${category.key}`}
        title={label}
        iconName={iconName}
        iconClassName={color}
        iconBackgroundClassName={bgColor}
        onPress={() => edit(category.key)}
      />
    );
  };

  const shown = categories.filter(({ hidden }) => !hidden);
  const hidden = categories.filter((category) => category.hidden);
  const isFull = isCustomCategoryLimitReached(categories);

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
          <SettingsItem
            testID="category-add"
            title={t("categorySettings.add")}
            subtitle={
              isFull
                ? t("categorySettings.errors.limitReached", {
                    max: MAX_VISIBLE_CUSTOM_CATEGORIES,
                  })
                : undefined
            }
            iconName="plus"
            onPress={isFull ? undefined : () => edit()}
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
