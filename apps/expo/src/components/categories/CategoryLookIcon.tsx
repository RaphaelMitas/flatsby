import type { CategoryLook } from "./useCategories";
import Icon from "~/lib/ui/custom/icons/Icon";

export function CategoryLookIcon({
  category,
  size,
}: {
  category: CategoryLook;
  size: number;
}) {
  return (
    <Icon name={category.iconName} size={size} className={category.color} />
  );
}
