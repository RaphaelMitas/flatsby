import type { CreateShoppingListItemFormValues } from "@flatsby/validators/shopping-list";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslations } from "use-intl";

import { useShoppingListSuggestions } from "@flatsby/api/hooks/useShoppingListSuggestions";
import { AI_AUTO_SELECT } from "@flatsby/validators/categories";
import { createShoppingListItemFormSchema } from "@flatsby/validators/shopping-list";

import { CategoryLookIcon } from "~/components/categories/CategoryLookIcon";
import { useCategories } from "~/components/categories/useCategories";
import { Badge } from "~/lib/ui/badge";
import { Button } from "~/lib/ui/button";
import { Input } from "~/lib/ui/input";
import { trpc } from "~/utils/api";
import { CategoryPicker } from "./ShoppingListCategory";

interface ShoppingListItemAddFormProps {
  onSubmit: (values: CreateShoppingListItemFormValues) => void;
  groupId: number;
}

export const ShoppingListItemAddForm = ({
  onSubmit,
  groupId,
}: ShoppingListItemAddFormProps) => {
  const t = useTranslations("shoppingList.item");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string>(AI_AUTO_SELECT);
  const { get } = useCategories("shopping");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { suggestionItems, showSuggestions } = useShoppingListSuggestions(
    (input) => trpc.shoppingList.suggestItems.queryOptions(input),
    groupId,
    name,
  );

  const handleSubmit = () => {
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const values = createShoppingListItemFormSchema.parse({
        name: name.trim(),
        categoryId,
      });
      onSubmit(values);
      setName("");
      setCategoryId(AI_AUTO_SELECT);
    } catch (error) {
      console.error("Form validation error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuggestionPress = (item: {
    name: string;
    categoryId: string;
  }) => {
    setName(item.name);
    setCategoryId(item.categoryId);
  };

  return (
    <View className="bg-background gap-4 p-4">
      {showSuggestions && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
          keyboardShouldPersistTaps="always"
        >
          {suggestionItems.map((item) => (
            <Badge
              key={item.name}
              testID="shopping-list-suggestion"
              variant="outline"
              label={item.name}
              size="lg"
              icon={
                <CategoryLookIcon category={get(item.categoryId)} size={20} />
              }
              onPress={() => handleSuggestionPress(item)}
            />
          ))}
        </ScrollView>
      )}
      <View className="flex-row items-center gap-3">
        <Input
          testID="shopping-list-item-input"
          className="flex-1"
          placeholder={t("addPlaceholder")}
          value={name}
          onChangeText={setName}
          returnKeyType="send"
          onSubmitEditing={handleSubmit}
          submitBehavior="submit"
          editable={!isSubmitting}
          maxLength={
            createShoppingListItemFormSchema.shape.name.maxLength ?? undefined
          }
        />

        <CategoryPicker
          testID="shopping-list-category-picker"
          value={categoryId}
          onChange={setCategoryId}
          iconButton
        />
        {name.trim().length > 0 && (
          <Button
            testID="shopping-list-add-item-button"
            title={t("add")}
            onPress={handleSubmit}
            disabled={isSubmitting}
            size="md"
          />
        )}
      </View>
    </View>
  );
};
