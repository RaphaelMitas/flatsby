import type { CategoryId } from "@flatsby/validators/categories";
import { useTranslations } from "next-intl";

import { categoryIconComponents } from "@flatsby/ui/categories/category-icons";
import { presentCategory } from "@flatsby/ui/categories/category-presentation";
import { resolveCategories } from "@flatsby/validators/group-categories";

import { ShoppingListItemDisplay } from "~/app/_components/ShoppingListItemDisplay";

interface DemoItem {
  id: number;
  name: "milk" | "bread" | "apples" | "eggs";
  categoryId: CategoryId;
  completed: boolean;
}

const demoItems: DemoItem[] = [
  { id: 1, name: "milk", categoryId: "dairy", completed: false },
  { id: 2, name: "bread", categoryId: "bakery", completed: false },
  { id: 3, name: "apples", categoryId: "produce", completed: true },
  { id: 4, name: "eggs", categoryId: "dairy", completed: false },
];

const builtins = resolveCategories("shopping", []);

export function ShoppingListDemo() {
  const t = useTranslations("marketing.demo");
  const tRoot = useTranslations();
  const categoryOf = (categoryId: CategoryId) => {
    const category = builtins.find(({ key }) => key === categoryId);
    return (
      category &&
      presentCategory(category, categoryIconComponents[category.icon], tRoot)
    );
  };
  return (
    <div className="flex flex-col gap-2">
      {demoItems.map((item) => (
        <ShoppingListItemDisplay
          key={item.id}
          name={t(item.name)}
          completed={item.completed}
          category={categoryOf(item.categoryId)}
        />
      ))}
    </div>
  );
}
