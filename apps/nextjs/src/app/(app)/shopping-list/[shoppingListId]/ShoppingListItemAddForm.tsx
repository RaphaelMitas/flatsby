"use client";

import type { CreateShoppingListItemFormValues } from "@flatsby/validators/shopping-list";
import { useRef } from "react";
import { useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";

import { useShoppingListSuggestions } from "@flatsby/api/hooks/useShoppingListSuggestions";
import { cn } from "@flatsby/ui";
import { Suggestion, Suggestions } from "@flatsby/ui/ai-elements/suggestion";
import { Button } from "@flatsby/ui/button";
import { Form, FormField, useForm } from "@flatsby/ui/form";
import { AI_AUTO_SELECT } from "@flatsby/validators/categories";
import { createShoppingListItemFormSchema } from "@flatsby/validators/shopping-list";

import { useCategories } from "~/hooks/use-categories";
import { useTRPC } from "~/trpc/react";
import { CategorySelector } from "./CategorySelector";
import { ShoppingListItemInputFormField } from "./ShoppingListItemInputFormField";

interface ShoppingListItemAddFormProps {
  onSubmit: (values: CreateShoppingListItemFormValues) => void;
  groupId: number;
}

export const ShoppingListItemAddForm = ({
  onSubmit,
  groupId,
}: ShoppingListItemAddFormProps) => {
  const t = useTranslations("shoppingList.item");
  const trpc = useTRPC();
  const inputRef = useRef<HTMLInputElement>(null);
  const { get } = useCategories("shopping");
  const form = useForm<
    CreateShoppingListItemFormValues,
    CreateShoppingListItemFormValues
  >({
    schema: createShoppingListItemFormSchema,
    defaultValues: {
      name: "",
      categoryId: AI_AUTO_SELECT,
    },
  });
  const handleSubmit = (values: CreateShoppingListItemFormValues) => {
    form.reset({
      name: "",
      categoryId: AI_AUTO_SELECT,
    });

    onSubmit(values);
    inputRef.current?.focus();
  };

  const nameValue = useWatch({ control: form.control, name: "name" });
  const { suggestionItems, showSuggestions } = useShoppingListSuggestions(
    (input) => trpc.shoppingList.suggestItems.queryOptions(input),
    groupId,
    nameValue,
  );

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => form.handleSubmit(handleSubmit)(e)}
        className="bg-background sticky bottom-0 flex flex-col gap-2 px-4 py-2"
      >
        {showSuggestions && (
          <Suggestions>
            {suggestionItems.map((item) => {
              const category = get(item.categoryId);
              return (
                <Suggestion
                  key={item.name}
                  suggestion={item.name}
                  onClick={(name) => {
                    form.setValue("name", name, { shouldDirty: true });
                    form.setValue("categoryId", item.categoryId);
                    inputRef.current?.focus();
                  }}
                >
                  <category.Icon
                    className={cn("size-3", category.classes.text)}
                  />
                  {item.name}
                </Suggestion>
              );
            })}
          </Suggestions>
        )}
        <div className="flex flex-row gap-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <ShoppingListItemInputFormField ref={inputRef} field={field} />
            )}
          />

          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelector
                iconButton
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
        <Button
          data-testid="shopping-list-add-item-button"
          type="submit"
          className={`md:block ${form.getFieldState("name").isDirty ? "block" : "hidden"}`}
        >
          {t("addItem")}
        </Button>
      </form>
    </Form>
  );
};
