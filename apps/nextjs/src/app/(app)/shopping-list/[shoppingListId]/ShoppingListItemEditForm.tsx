import type { CreateShoppingListItemFormValues } from "@flatsby/validators/shopping-list";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@flatsby/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  useForm,
} from "@flatsby/ui/form";
import { Input } from "@flatsby/ui/input";
import {
  createShoppingListItemFormSchema,
  shoppingListItemNameSchema,
} from "@flatsby/validators/shopping-list";

import { CategorySelector } from "./CategorySelector";

interface ShoppingListItemEditFormProps {
  initialValues: CreateShoppingListItemFormValues;
  onSubmit: (values: CreateShoppingListItemFormValues) => void;
  onCancel: () => void;
}

export const ShoppingListItemEditForm = ({
  initialValues,
  onSubmit,
  onCancel,
}: ShoppingListItemEditFormProps) => {
  const t = useTranslations();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm({
    schema: createShoppingListItemFormSchema,
    defaultValues: initialValues,
  });

  useEffect(() => {
    form.setFocus("name");
  }, [form]);

  const handleSubmit = (values: CreateShoppingListItemFormValues) => {
    setIsSubmitting(true);
    void onSubmit(values);
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form
        data-testid="shopping-list-item-edit-form"
        onSubmit={form.handleSubmit(handleSubmit)}
      >
        <div className="flex w-full flex-col gap-2">
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="flex-1">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        {...field}
                        data-testid="shopping-list-item-input"
                        placeholder={t("shoppingList.item.inputPlaceholder")}
                        maxLength={
                          shoppingListItemNameSchema.maxLength ?? undefined
                        }
                        className="h-10"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormControl>
                  <CategorySelector
                    value={field.value}
                    onChange={field.onChange}
                  />
                </FormControl>
              )}
            />
          </div>
          <div className="mt-auto flex gap-2">
            <Button
              className="flex-1"
              variant="ghost"
              type="reset"
              disabled={isSubmitting}
              onClick={() => {
                form.reset();
                onCancel();
              }}
            >
              {t("shoppingList.item.cancelLowercase")}
            </Button>
            <Button
              data-testid="shopping-list-item-edit-save"
              className="flex-1"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
};
