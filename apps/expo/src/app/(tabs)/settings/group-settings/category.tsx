import type { CategoryIcon } from "@flatsby/validators/category-icons";
import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  CategoryKind,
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
  getCategoryTextColor,
  pickableCategoryColors,
} from "@flatsby/validators/expenses/category-colors";
import {
  categoryKindSchema,
  MAX_CATEGORY_NAME_LENGTH,
  newCustomCategoryKey,
  resolveCategories,
  saveCategorySchema,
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
  const params = useLocalSearchParams<{ kind?: string; key?: string }>();
  const kind = categoryKindSchema.safeParse(params.kind).data ?? "shopping";
  const [newKey] = useState(newCustomCategoryKey);
  const { categories } = useCategories(kind);
  const category = categories.find(({ key }) => key === params.key);

  return (
    <CategoryForm
      key={category?.key ?? newKey}
      kind={kind}
      categoryKey={category?.key ?? newKey}
      category={category}
    />
  );
}

function CategoryForm({
  kind,
  categoryKey,
  category,
}: {
  kind: CategoryKind;
  categoryKey: string;
  category: ResolvedCategory | undefined;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { selectedGroupId } = useShoppingStore();
  const groupId = selectedGroupId ?? 0;
  const save = useSaveCategory(groupId);
  const builtin = resolveCategories(kind, []).find(
    ({ key }) => key === categoryKey,
  );
  const hasIcon = !builtin || kind === "shopping";

  const form = useForm({
    schema: saveCategorySchema,
    defaultValues: {
      groupId,
      kind,
      key: categoryKey,
      name: category?.name ?? null,
      icon:
        category && hasIcon && category.icon !== builtin?.icon
          ? category.icon
          : null,
      color:
        category && category.color !== builtin?.color ? category.color : null,
      hidden: category?.hidden ?? false,
    },
  });
  const icon = useWatch({ control: form.control, name: "icon" });
  const color = useWatch({ control: form.control, name: "color" });
  const shownIcon = icon ?? builtin?.icon;
  const shownColor = color ?? builtin?.color;

  const submit = (input: SaveCategoryInput) => {
    save.mutate(input);
    router.back();
  };

  const reset = () =>
    submit({
      groupId,
      kind,
      key: categoryKey,
      name: null,
      icon: null,
      color: null,
      hidden: false,
    });

  return (
    <AppScrollView contentContainerClassName="p-4 pb-8">
      <Stack.Screen
        options={{
          title: category
            ? t("categorySettings.editTitle")
            : t("categorySettings.newTitle"),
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
                value={field.value ?? ""}
                onChangeText={(text) =>
                  field.onChange(text === "" ? null : text)
                }
                onBlur={field.onBlur}
                placeholder={
                  builtin?.defaultName
                    ? t(builtin.defaultName)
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
                    selected={shownIcon}
                    color={shownColor}
                    onPick={(picked) =>
                      field.onChange(picked === builtin?.icon ? null : picked)
                    }
                  />
                  <FormMessage />
                </>
              )}
            />
          </>
        )}

        <Label className="mt-6 mb-2">{t("categorySettings.form.color")}</Label>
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
                    accessibilityState={{ selected: shownColor === key }}
                    onPress={() =>
                      field.onChange(key === builtin?.color ? null : key)
                    }
                    className={cn(
                      "h-10 w-10 items-center justify-center rounded-full",
                      categoryFillColorMap[key],
                    )}
                  >
                    {shownColor === key && (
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

        {categoryKey !== "other" && (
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
                  checked={field.value}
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
        onPress={form.handleSubmit(submit)}
      />

      {category?.changed && (
        <Button
          testID="category-reset"
          title={t("categorySettings.form.reset")}
          variant="ghost"
          icon="rotate-ccw"
          className="mt-4"
          onPress={reset}
        />
      )}
    </AppScrollView>
  );
}

const iconTileClasses = (
  isSelected: boolean,
  color: CategoryColorKey | undefined,
) => {
  if (!isSelected) return { tile: "bg-muted", icon: "text-foreground" };
  if (!color) return { tile: "bg-primary", icon: "text-primary-foreground" };
  return {
    tile: cn(
      "border-2",
      categoryBgColorMap[color],
      categoryBorderColorMap[color],
    ),
    icon: getCategoryTextColor(color),
  };
};

function IconGrid({
  selected,
  color,
  onPick,
}: {
  selected: CategoryIcon | undefined;
  color: CategoryColorKey | undefined;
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
