import type {
  CategoryRowKind,
  ResolvedCategory,
} from "@flatsby/validators/group-categories";
import { useTranslations } from "use-intl";

import {
  isCustomCategoryLimitReached,
  visibleCustomLimit,
} from "@flatsby/validators/group-categories";

import type { CategoryLook } from "./useCategories";
import { SettingsItem } from "~/components/settings/SettingsItem";

export function CategorySettingsRow({
  look,
  testID,
  subtitle,
  onPress,
}: {
  look: CategoryLook;
  testID: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <SettingsItem
      testID={testID}
      title={look.label}
      subtitle={subtitle}
      iconName={look.iconName}
      iconClassName={look.color}
      iconBackgroundClassName={look.bgColor}
      onPress={onPress}
    />
  );
}

export function AddCategoryRow({
  kind,
  categories,
  title,
  testID,
  onPress,
}: {
  kind: CategoryRowKind;
  categories: readonly ResolvedCategory[];
  title: string;
  testID: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const isFull = isCustomCategoryLimitReached(kind, categories);
  return (
    <SettingsItem
      testID={testID}
      title={title}
      subtitle={
        isFull
          ? t("categorySettings.errors.limitReached", {
              max: visibleCustomLimit(kind),
            })
          : undefined
      }
      iconName="plus"
      onPress={isFull ? undefined : onPress}
    />
  );
}
