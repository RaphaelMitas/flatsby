import type { CategoryId } from "@flatsby/validators/categories";
import type { LucideIcon } from "lucide-react";
import { CakeSlice, Carrot, Milk } from "lucide-react";
import { useTranslations } from "next-intl";

import { presentCategory } from "@flatsby/ui/categories/category-presentation";
import { resolveCategories } from "@flatsby/validators/group-categories";

import { ShoppingListItemDisplay } from "~/app/_components/ShoppingListItemDisplay";

interface DemoItem {
  id: number;
  name: "milk" | "bread" | "apples" | "eggs";
  categoryId: CategoryId;
  Icon: LucideIcon;
  completed: boolean;
}

const demoItems: DemoItem[] = [
  { id: 1, name: "milk", categoryId: "dairy", Icon: Milk, completed: false },
  {
    id: 2,
    name: "bread",
    categoryId: "bakery",
    Icon: CakeSlice,
    completed: false,
  },
  {
    id: 3,
    name: "apples",
    categoryId: "produce",
    Icon: Carrot,
    completed: true,
  },
  { id: 4, name: "eggs", categoryId: "dairy", Icon: Milk, completed: false },
];

const builtins = resolveCategories("shopping", []);

export function ShoppingListDemo() {
  const t = useTranslations("marketing.demo");
  const tRoot = useTranslations();
  const categoryOf = ({ categoryId, Icon }: DemoItem) => {
    const category = builtins.find(({ key }) => key === categoryId);
    return category && presentCategory(category, Icon, tRoot);
  };
  return (
    <div className="flex flex-col gap-2">
      {demoItems.map((item) => (
        <ShoppingListItemDisplay
          key={item.id}
          name={t(item.name)}
          completed={item.completed}
          category={categoryOf(item)}
        />
      ))}
    </div>
  );
}
