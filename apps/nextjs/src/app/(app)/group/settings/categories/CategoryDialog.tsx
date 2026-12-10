"use client";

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
  categoryTakesIcon,
  MAX_CATEGORY_NAME_LENGTH,
  resetCategoryInput,
  saveCategorySchema,
} from "@flatsby/validators/group-categories";

export function CategoryDialog({
  defaults,
  category,
  onClose,
  onSave,
}: {
  defaults: SaveCategoryInput;
  category: ResolvedCategory | undefined;
  onClose: () => void;
  onSave: (input: SaveCategoryInput) => void;
}) {
  const t = useTranslations();
  const form = useForm({ schema: saveCategorySchema, defaultValues: defaults });
  const { isDirty } = form.formState;
  const [name, icon, color] = useWatch({
    control: form.control,
    name: ["name", "icon", "color"],
  });
  const defaultLabel = category?.defaultName ? t(category.defaultName) : null;
  const shownName = name === undefined ? category?.name : name;
  const shownIcon = icon ?? category?.icon;
  const shownColor = color ?? category?.color;
  const PreviewIcon = shownIcon && categoryIconComponents[shownIcon];
  const preview = shownColor && categoryClasses(shownColor);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-11/12 overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {category
              ? t("categorySettings.editTitle")
              : t("categorySettings.newTitle")}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((input) =>
              category && !isDirty ? onClose() : onSave(input),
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
              <span
                className={cn(
                  "line-clamp-1 font-semibold",
                  !shownName && !defaultLabel && "text-muted-foreground",
                )}
              >
                {shownName ||
                  defaultLabel ||
                  t("categorySettings.form.namePlaceholder")}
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
                      value={shownName ?? ""}
                      onChange={(event) =>
                        field.onChange(event.target.value || null)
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
                          const selected = shownIcon === name;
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

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("categorySettings.form.color")}</FormLabel>
                  <div className="flex flex-wrap gap-2">
                    {pickableCategoryColors.map((key) => {
                      const selected = shownColor === key;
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
                        checked={field.value ?? category?.hidden ?? false}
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
