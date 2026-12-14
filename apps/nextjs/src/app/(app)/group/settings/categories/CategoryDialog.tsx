"use client";

import type { CategoryColorKey } from "@flatsby/validators/expenses/category-colors";
import type {
  ResolvedCategory,
  SaveCategoryInput,
} from "@flatsby/validators/group-categories";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";

import { cn } from "@flatsby/ui";
import { Button } from "@flatsby/ui/button";
import { categoryIconComponents } from "@flatsby/ui/categories/category-icons";
import { categoryClasses } from "@flatsby/ui/categories/category-presentation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@flatsby/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "@flatsby/ui/form";
import { Input } from "@flatsby/ui/input";
import { Switch } from "@flatsby/ui/switch";
import { categoryIcons } from "@flatsby/validators/category-icons";
import { pickableCategoryColors } from "@flatsby/validators/expenses/category-colors";
import {
  categoryTakesColor,
  categoryTakesDescription,
  categoryTakesIcon,
  hasCategoryChange,
  MAX_CATEGORY_DESCRIPTION_LENGTH,
  MAX_CATEGORY_NAME_LENGTH,
  resetCategoryInput,
  saveCategorySchema,
  shownCategoryLook,
  SUBCATEGORY_KIND,
} from "@flatsby/validators/group-categories";

export function CategoryDialog({
  defaults,
  category,
  groupColor,
  onClose,
  onSave,
}: {
  defaults: SaveCategoryInput;
  category?: ResolvedCategory;
  groupColor?: CategoryColorKey;
  onClose: () => void;
  onSave: (input: SaveCategoryInput) => void;
}) {
  const t = useTranslations();
  const form = useForm({ schema: saveCategorySchema, defaultValues: defaults });
  const shown = shownCategoryLook(
    useWatch({ control: form.control }),
    category,
  );
  const defaultLabel = category?.defaultName ? t(category.defaultName) : null;
  const defaultDescription = category?.defaultDescription
    ? t(category.defaultDescription)
    : null;
  const description = shown.description ?? defaultDescription;
  const PreviewIcon = shown.icon && categoryIconComponents[shown.icon];
  const previewColor = shown.color ?? groupColor;
  const preview = previewColor && categoryClasses(previewColor);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-11/12 overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {defaults.kind === SUBCATEGORY_KIND
              ? t(
                  category
                    ? "categorySettings.subcategories.editTitle"
                    : "categorySettings.subcategories.newTitle",
                )
              : t(
                  category
                    ? "categorySettings.editTitle"
                    : "categorySettings.newTitle",
                )}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((input) =>
              hasCategoryChange(input) ? onSave(input) : onClose(),
            )}
            className="flex flex-col gap-5"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-full",
                  preview ? preview.bg : "bg-muted",
                )}
              >
                {PreviewIcon && (
                  <PreviewIcon className={cn("size-5", preview?.text)} />
                )}
              </span>
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    "line-clamp-1 font-semibold",
                    !shown.name && !defaultLabel && "text-muted-foreground",
                  )}
                >
                  {shown.name ||
                    defaultLabel ||
                    t("categorySettings.form.namePlaceholder")}
                </span>
                {description && (
                  <span className="text-muted-foreground line-clamp-2 text-sm">
                    {description}
                  </span>
                )}
              </span>
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("categorySettings.form.name")}</FormLabel>
                  <FormControl>
                    <Input
                      ref={field.ref}
                      name={field.name}
                      onBlur={field.onBlur}
                      value={shown.name ?? ""}
                      onChange={(event) =>
                        field.onChange(
                          event.target.value.trim() ? event.target.value : null,
                        )
                      }
                      data-testid="category-name-input"
                      placeholder={
                        defaultLabel ??
                        t("categorySettings.form.namePlaceholder")
                      }
                      maxLength={MAX_CATEGORY_NAME_LENGTH}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {categoryTakesDescription(defaults.kind, defaults.key) && (
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t("categorySettings.form.description")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        ref={field.ref}
                        name={field.name}
                        onBlur={field.onBlur}
                        value={shown.description ?? ""}
                        onChange={(event) =>
                          field.onChange(
                            event.target.value.trim()
                              ? event.target.value
                              : null,
                          )
                        }
                        data-testid="category-description-input"
                        placeholder={
                          defaultDescription ??
                          t("categorySettings.form.descriptionPlaceholder")
                        }
                        maxLength={MAX_CATEGORY_DESCRIPTION_LENGTH}
                      />
                    </FormControl>
                    <FormDescription>
                      {t("categorySettings.form.descriptionHint")}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {categoryTakesIcon(defaults.kind, defaults.key) && (
              <FormField
                control={form.control}
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("categorySettings.form.icon")}</FormLabel>
                    <div className="bg-muted/50 max-h-44 overflow-y-auto rounded-lg border p-2">
                      <div className="flex flex-wrap gap-1.5">
                        {categoryIcons.map((name) => {
                          const Glyph = categoryIconComponents[name];
                          const selected = shown.icon === name;
                          return (
                            <button
                              key={name}
                              type="button"
                              data-testid={`category-icon-${name}`}
                              aria-label={name}
                              aria-pressed={selected}
                              onClick={() => field.onChange(name)}
                              className={cn(
                                "grid size-9 place-items-center rounded-full transition-colors",
                                selected
                                  ? "bg-primary text-primary-foreground"
                                  : "hover:bg-muted",
                              )}
                            >
                              <Glyph className="size-4.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {categoryTakesColor(defaults.kind) && (
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("categorySettings.form.color")}</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {pickableCategoryColors.map((key) => {
                        const selected = shown.color === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            data-testid={`category-color-${key}`}
                            aria-label={t(`categorySettings.colors.${key}`)}
                            aria-pressed={selected}
                            onClick={() => field.onChange(key)}
                            className={cn(
                              "ring-offset-background grid size-8 place-items-center rounded-full",
                              categoryClasses(key).fill,
                              selected && "ring-ring ring-2 ring-offset-2",
                            )}
                          >
                            {selected && (
                              <Check className="text-background size-4" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {defaults.key !== "other" && (
              <FormField
                control={form.control}
                name="hidden"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-4">
                    <div className="grid gap-1">
                      <FormLabel>{t("categorySettings.form.hidden")}</FormLabel>
                      <FormDescription>
                        {t("categorySettings.form.hiddenHint")}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        data-testid="category-hidden-switch"
                        checked={shown.hidden}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            <Button type="submit" data-testid="category-save">
              {category
                ? t("categorySettings.form.save")
                : t("categorySettings.form.create")}
            </Button>
          </form>
        </Form>
        {category?.changed && (
          <Button
            variant="ghost"
            data-testid="category-reset"
            onClick={() =>
              onSave(resetCategoryInput(defaults.groupId, category))
            }
          >
            {t("categorySettings.form.reset")}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
