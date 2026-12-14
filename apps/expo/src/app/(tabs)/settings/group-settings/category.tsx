import type { CategoryIcon } from "@flatsby/validators/category-icons";
import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  ResolvedCategory,
  SaveCategoryInput,
} from "@flatsby/validators/group-categories";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useWatch } from "react-hook-form";
import { useTranslations } from "use-intl";

import { categoryIcons } from "@flatsby/validators/category-icons";
import {
  categoryBgColorMap,
  categoryBorderColorMap,
  categoryFillColorMap,
  categoryTextColorMap,
  pickableCategoryColors,
} from "@flatsby/validators/expenses/category-colors";
import {
  categoryRowKindSchema,
  categoryTakesColor,
  categoryTakesDescription,
  categoryTakesIcon,
  editCategoryInput,
  hasCategoryChange,
  MAX_CATEGORY_DESCRIPTION_LENGTH,
  MAX_CATEGORY_NAME_LENGTH,
  newCategoryInput,
  newSubcategoryInput,
  resetCategoryInput,
  saveCategorySchema,
  shownCategoryLook,
  SUBCATEGORY_KIND,
} from "@flatsby/validators/group-categories";

import { useCategories } from "~/components/categories/useCategories";
import { useSaveCategory } from "~/components/categories/useSaveCategory";
import { AppScrollView } from "~/lib/components/keyboard-aware-scroll-view";
import { Button } from "~/lib/ui/button";
import Icon from "~/lib/ui/custom/icons/Icon";
import { Form, FormField, FormMessage, useForm } from "~/lib/ui/form";
import { Input } from "~/lib/ui/input";
import { Label } from "~/lib/ui/label";
import { Switch } from "~/lib/ui/switch";
import { cn } from "~/lib/utils";
import { useShoppingStore } from "~/utils/shopping-store";

export default function CategoryEditScreen() {
  const params = useLocalSearchParams<{
    kind?: string;
    key?: string;
    parent?: string;
  }>();
  const kind = categoryRowKindSchema.safeParse(params.kind).data ?? "shopping";
  const parent = params.parent ?? "";
  const { selectedGroupId } = useShoppingStore();
  const groupId = selectedGroupId ?? 0;
  const { categories, subcategoriesOf } = useCategories(
    kind === "shopping" ? "shopping" : "expense",
  );
  const [created] = useState(() =>
    kind === SUBCATEGORY_KIND
      ? newSubcategoryInput(groupId, parent)
      : newCategoryInput(groupId, kind, categories),
  );
  const siblings =
    kind === SUBCATEGORY_KIND ? subcategoriesOf(parent) : categories;
  const category = siblings.find(({ key }) => key === params.key);
  const defaults = category ? editCategoryInput(groupId, category) : created;
  const group =
    kind === SUBCATEGORY_KIND
      ? categories.find(({ key }) => key === parent)
      : undefined;

  return (
    <CategoryForm
      key={defaults.key}
      defaults={defaults}
      category={category}
      groupColor={group?.color}
    />
  );
}

function CategoryForm({
  defaults,
  category,
  groupColor,
}: {
  defaults: SaveCategoryInput;
  category: ResolvedCategory | undefined;
  groupColor: CategoryColorKey | undefined;
}) {
  const t = useTranslations();
  const router = useRouter();
  const save = useSaveCategory(defaults.groupId);
  const hasIcon = categoryTakesIcon(defaults.kind, defaults.key);
  const isSubcategory = defaults.kind === SUBCATEGORY_KIND;

  const form = useForm({ schema: saveCategorySchema, defaultValues: defaults });
  const shown = shownCategoryLook(
    useWatch({ control: form.control }),
    category,
  );

  const leave = (input?: SaveCategoryInput) => {
    if (input) save.mutate(input);
    router.back();
  };

  return (
    <AppScrollView contentContainerClassName="p-4 pb-8">
      <Stack.Screen
        options={{
          title: category
            ? t(
                isSubcategory
                  ? "categorySettings.subcategories.editTitle"
                  : "categorySettings.editTitle",
              )
            : t(
                isSubcategory
                  ? "categorySettings.subcategories.newTitle"
                  : "categorySettings.newTitle",
              ),
        }}
      />
      <Form {...form}>
        <Label className="mb-2">{t("categorySettings.form.name")}</Label>
        <FormField
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <>
              <Input
                testID="category-name-input"
                value={shown.name ?? ""}
                onChangeText={(text) =>
                  field.onChange(text.trim() ? text : null)
                }
                onBlur={field.onBlur}
                placeholder={
                  category?.defaultName
                    ? t(category.defaultName)
                    : t("categorySettings.form.namePlaceholder")
                }
                error={!!fieldState.error}
                maxLength={MAX_CATEGORY_NAME_LENGTH}
                autoFocus={!category}
              />
              <FormMessage />
            </>
          )}
        />

        {categoryTakesDescription(defaults.kind, defaults.key) && (
          <>
            <Label className="mt-6 mb-2">
              {t("categorySettings.form.description")}
            </Label>
            <FormField
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <>
                  <Input
                    testID="category-description-input"
                    value={shown.description ?? ""}
                    onChangeText={(text) =>
                      field.onChange(text.trim() ? text : null)
                    }
                    onBlur={field.onBlur}
                    placeholder={
                      category?.defaultDescription
                        ? t(category.defaultDescription)
                        : t("categorySettings.form.descriptionPlaceholder")
                    }
                    error={!!fieldState.error}
                    maxLength={MAX_CATEGORY_DESCRIPTION_LENGTH}
                  />
                  <Text className="text-muted-foreground mt-1 text-sm">
                    {t("categorySettings.form.descriptionHint")}
                  </Text>
                  <FormMessage />
                </>
              )}
            />
          </>
        )}

        {hasIcon && (
          <>
            <Label className="mt-6 mb-2">
              {t("categorySettings.form.icon")}
            </Label>
            <FormField
              name="icon"
              control={form.control}
              render={({ field }) => (
                <>
                  <IconGrid
                    selected={shown.icon}
                    color={groupColor ?? shown.color}
                    onPick={field.onChange}
                  />
                  <FormMessage />
                </>
              )}
            />
          </>
        )}

        {categoryTakesColor(defaults.kind) && (
          <>
            <Label className="mt-6 mb-2">
              {t("categorySettings.form.color")}
            </Label>
            <FormField
              name="color"
              control={form.control}
              render={({ field }) => (
                <>
                  <View className="flex-row flex-wrap gap-1.5">
                    {pickableCategoryColors.map((key) => (
                      <Pressable
                        key={key}
                        testID={`category-color-${key}`}
                        accessibilityRole="button"
                        accessibilityLabel={t(`categorySettings.colors.${key}`)}
                        accessibilityState={{ selected: shown.color === key }}
                        onPress={() => field.onChange(key)}
                        className={cn(
                          "h-10 w-10 items-center justify-center rounded-full",
                          categoryFillColorMap[key],
                        )}
                      >
                        {shown.color === key && (
                          <Icon
                            name="check"
                            size={18}
                            className="text-white dark:text-zinc-900"
                          />
                        )}
                      </Pressable>
                    ))}
                  </View>
                  <FormMessage />
                </>
              )}
            />
          </>
        )}

        {defaults.key !== "other" && (
          <FormField
            name="hidden"
            control={form.control}
            render={({ field }) => (
              <View className="mt-6 flex-row items-center gap-4">
                <View className="flex-1 gap-1">
                  <Label>{t("categorySettings.form.hidden")}</Label>
                  <Text className="text-muted-foreground text-sm">
                    {t("categorySettings.form.hiddenHint")}
                  </Text>
                </View>
                <Switch
                  testID="category-hidden-switch"
                  checked={shown.hidden}
                  onCheckedChange={field.onChange}
                />
              </View>
            )}
          />
        )}
      </Form>

      <Button
        testID="category-save"
        className="mt-8"
        size="lg"
        title={
          category
            ? t("categorySettings.form.save")
            : t("categorySettings.form.create")
        }
        onPress={form.handleSubmit((input) =>
          leave(hasCategoryChange(input) ? input : undefined),
        )}
      />

      {category?.changed && (
        <Button
          testID="category-reset"
          title={t("categorySettings.form.reset")}
          variant="ghost"
          icon="rotate-ccw"
          className="mt-4"
          onPress={() => leave(resetCategoryInput(defaults.groupId, category))}
        />
      )}
    </AppScrollView>
  );
}

const iconTileClasses = (
  isSelected: boolean,
  color: CategoryColorKey | null | undefined,
) => {
  if (!isSelected) return { tile: "bg-muted", icon: "text-foreground" };
  if (!color) return { tile: "bg-primary", icon: "text-primary-foreground" };
  return {
    tile: cn(
      "border-2",
      categoryBgColorMap[color],
      categoryBorderColorMap[color],
    ),
    icon: categoryTextColorMap[color],
  };
};

function IconGrid({
  selected,
  color,
  onPick,
}: {
  selected: CategoryIcon | null | undefined;
  color: CategoryColorKey | null | undefined;
  onPick: (icon: CategoryIcon) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {categoryIcons.map((icon) => {
        const isSelected = selected === icon;
        const classes = iconTileClasses(isSelected, color);
        return (
          <Pressable
            key={icon}
            testID={`category-icon-${icon}`}
            accessibilityRole="button"
            accessibilityLabel={icon}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onPick(icon)}
            className={cn(
              "h-10 w-10 items-center justify-center rounded-full",
              classes.tile,
            )}
          >
            <Icon name={icon} size={18} className={classes.icon} />
          </Pressable>
        );
      })}
    </View>
  );
}
