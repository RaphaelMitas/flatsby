import type { ResolvedCategory } from "@flatsby/validators/group-categories";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { SUBCATEGORY_KIND } from "@flatsby/validators/group-categories";

import {
  AddCategoryRow,
  CategorySettingsRow,
} from "~/components/categories/CategorySettingsRow";
import { useCategories } from "~/components/categories/useCategories";
import { SettingsSection } from "~/components/settings/SettingsSection";
import { AppScrollView } from "~/lib/components/keyboard-aware-scroll-view";
import { SafeAreaView } from "~/lib/ui/safe-area";

export default function SubcategorySettingsScreen() {
  const t = useTranslations();
  const router = useRouter();
  const { group: groupKey = "" } = useLocalSearchParams<{ group?: string }>();
  const { categories, look, subcategoriesOf } = useCategories("expense");
  const group = categories.find(({ key }) => key === groupKey);
  const subcategories = subcategoriesOf(groupKey);

  const editSubcategory = (key?: string) =>
    router.push({
      pathname: "/(tabs)/settings/group-settings/category",
      params: { kind: SUBCATEGORY_KIND, parent: groupKey, ...(key && { key }) },
    });

  const row = (subcategory: ResolvedCategory) => (
    <CategorySettingsRow
      key={subcategory.key}
      testID={`subcategory-row-${subcategory.key}`}
      look={look(subcategory)}
      onPress={() => editSubcategory(subcategory.key)}
    />
  );

  const hidden = subcategories.filter((subcategory) => subcategory.hidden);

  return (
    <SafeAreaView>
      <AppScrollView contentContainerClassName="pb-8">
        {group && (
          <>
            <Stack.Screen options={{ title: look(group).label }} />
            <SettingsSection>
              <CategorySettingsRow
                testID="category-group-row"
                look={look(group)}
                subtitle={t("categorySettings.editTitle")}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/settings/group-settings/category",
                    params: { kind: "expense", key: group.key },
                  })
                }
              />
            </SettingsSection>
          </>
        )}

        <SettingsSection title={t("categorySettings.subcategories.title")}>
          {subcategories.filter(({ hidden }) => !hidden).map(row)}
          <AddCategoryRow
            kind={SUBCATEGORY_KIND}
            categories={subcategories}
            title={t("categorySettings.subcategories.add")}
            testID="subcategory-add"
            onPress={() => editSubcategory()}
          />
        </SettingsSection>

        {hidden.length > 0 && (
          <SettingsSection title={t("categorySettings.hiddenSection")}>
            {hidden.map(row)}
          </SettingsSection>
        )}
      </AppScrollView>
    </SafeAreaView>
  );
}
