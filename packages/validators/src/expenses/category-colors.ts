import { z } from "zod/v4";

export const categoryColorKeys = [
  "primary",
  "orange",
  "blue",
  "cyan",
  "pink",
  "purple",
  "gray",
  "red",
  "green",
  "yellow",
  "zinc",
  "amber",
  "lime",
  "emerald",
  "teal",
  "sky",
  "indigo",
  "violet",
  "fuchsia",
  "rose",
] as const;

export type CategoryColorKey = (typeof categoryColorKeys)[number];
export type CategoryColorVariant = "default" | "inverted";

const categoryColorKeySet = new Set<string>(categoryColorKeys);

export function isCategoryColorKey(value: string): value is CategoryColorKey {
  return categoryColorKeySet.has(value);
}

export const pickableCategoryColors = [
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
  "gray",
  "zinc",
] as const satisfies readonly CategoryColorKey[];

export const categoryColorSchema = z.enum(pickableCategoryColors);

export const categoryTextColorMap: Record<
  CategoryColorKey,
  Record<CategoryColorVariant, string>
> = {
  primary: {
    default: "text-primary",
    inverted: "text-primary",
  },
  orange: {
    default: "text-orange-700 dark:text-orange-300",
    inverted: "text-orange-300 dark:text-orange-600",
  },
  blue: {
    default: "text-blue-700 dark:text-blue-300",
    inverted: "text-blue-300 dark:text-blue-600",
  },
  cyan: {
    default: "text-cyan-700 dark:text-cyan-300",
    inverted: "text-cyan-300 dark:text-cyan-600",
  },
  pink: {
    default: "text-pink-700 dark:text-pink-300",
    inverted: "text-pink-300 dark:text-pink-600",
  },
  purple: {
    default: "text-purple-700 dark:text-purple-300",
    inverted: "text-purple-300 dark:text-purple-600",
  },
  gray: {
    default: "text-gray-700 dark:text-gray-300",
    inverted: "text-gray-300 dark:text-gray-600",
  },
  red: {
    default: "text-red-700 dark:text-red-300",
    inverted: "text-red-300 dark:text-red-600",
  },
  green: {
    default: "text-green-700 dark:text-green-300",
    inverted: "text-green-300 dark:text-green-600",
  },
  yellow: {
    default: "text-yellow-700 dark:text-yellow-300",
    inverted: "text-yellow-300 dark:text-yellow-600",
  },
  zinc: {
    default: "text-zinc-700 dark:text-zinc-300",
    inverted: "text-zinc-300 dark:text-zinc-600",
  },
  amber: {
    default: "text-amber-700 dark:text-amber-300",
    inverted: "text-amber-300 dark:text-amber-600",
  },
  lime: {
    default: "text-lime-700 dark:text-lime-300",
    inverted: "text-lime-300 dark:text-lime-600",
  },
  emerald: {
    default: "text-emerald-700 dark:text-emerald-300",
    inverted: "text-emerald-300 dark:text-emerald-600",
  },
  teal: {
    default: "text-teal-700 dark:text-teal-300",
    inverted: "text-teal-300 dark:text-teal-600",
  },
  sky: {
    default: "text-sky-700 dark:text-sky-300",
    inverted: "text-sky-300 dark:text-sky-600",
  },
  indigo: {
    default: "text-indigo-700 dark:text-indigo-300",
    inverted: "text-indigo-300 dark:text-indigo-600",
  },
  violet: {
    default: "text-violet-700 dark:text-violet-300",
    inverted: "text-violet-300 dark:text-violet-600",
  },
  fuchsia: {
    default: "text-fuchsia-700 dark:text-fuchsia-300",
    inverted: "text-fuchsia-300 dark:text-fuchsia-600",
  },
  rose: {
    default: "text-rose-700 dark:text-rose-300",
    inverted: "text-rose-300 dark:text-rose-600",
  },
};

export function getCategoryTextColor(
  colorKey: CategoryColorKey,
  variant: CategoryColorVariant = "default",
): string {
  return categoryTextColorMap[colorKey][variant];
}

export const categoryHoverTextColorMap: Record<CategoryColorKey, string> = {
  primary:
    "md:group-hover:text-primary md:group-hover:dark:text-primary-foreground",
  orange: "md:group-hover:text-orange-300 md:group-hover:dark:text-orange-600",
  blue: "md:group-hover:text-blue-300 md:group-hover:dark:text-blue-600",
  cyan: "md:group-hover:text-cyan-300 md:group-hover:dark:text-cyan-600",
  pink: "md:group-hover:text-pink-300 md:group-hover:dark:text-pink-600",
  purple: "md:group-hover:text-purple-300 md:group-hover:dark:text-purple-600",
  gray: "md:group-hover:text-gray-300 md:group-hover:dark:text-gray-600",
  red: "md:group-hover:text-red-300 md:group-hover:dark:text-red-600",
  green: "md:group-hover:text-green-300 md:group-hover:dark:text-green-600",
  yellow: "md:group-hover:text-yellow-300 md:group-hover:dark:text-yellow-600",
  zinc: "md:group-hover:text-zinc-300 md:group-hover:dark:text-zinc-600",
  amber: "md:group-hover:text-amber-300 md:group-hover:dark:text-amber-600",
  lime: "md:group-hover:text-lime-300 md:group-hover:dark:text-lime-600",
  emerald:
    "md:group-hover:text-emerald-300 md:group-hover:dark:text-emerald-600",
  teal: "md:group-hover:text-teal-300 md:group-hover:dark:text-teal-600",
  sky: "md:group-hover:text-sky-300 md:group-hover:dark:text-sky-600",
  indigo: "md:group-hover:text-indigo-300 md:group-hover:dark:text-indigo-600",
  violet: "md:group-hover:text-violet-300 md:group-hover:dark:text-violet-600",
  fuchsia:
    "md:group-hover:text-fuchsia-300 md:group-hover:dark:text-fuchsia-600",
  rose: "md:group-hover:text-rose-300 md:group-hover:dark:text-rose-600",
};

export const categoryBgColorMap: Record<CategoryColorKey, string> = {
  primary: "bg-primary/10",
  orange: "bg-orange-100 dark:bg-orange-900/30",
  blue: "bg-blue-100 dark:bg-blue-900/30",
  cyan: "bg-cyan-100 dark:bg-cyan-900/30",
  pink: "bg-pink-100 dark:bg-pink-900/30",
  purple: "bg-purple-100 dark:bg-purple-900/30",
  gray: "bg-gray-100 dark:bg-gray-900/30",
  red: "bg-red-100 dark:bg-red-900/30",
  green: "bg-green-100 dark:bg-green-900/30",
  yellow: "bg-yellow-100 dark:bg-yellow-900/30",
  zinc: "bg-zinc-100 dark:bg-zinc-900/30",
  amber: "bg-amber-100 dark:bg-amber-900/30",
  lime: "bg-lime-100 dark:bg-lime-900/30",
  emerald: "bg-emerald-100 dark:bg-emerald-900/30",
  teal: "bg-teal-100 dark:bg-teal-900/30",
  sky: "bg-sky-100 dark:bg-sky-900/30",
  indigo: "bg-indigo-100 dark:bg-indigo-900/30",
  violet: "bg-violet-100 dark:bg-violet-900/30",
  fuchsia: "bg-fuchsia-100 dark:bg-fuchsia-900/30",
  rose: "bg-rose-100 dark:bg-rose-900/30",
};

export const categoryFillColorMap: Record<CategoryColorKey, string> = {
  primary: "bg-primary",
  orange: "bg-orange-600 dark:bg-orange-300",
  blue: "bg-blue-600 dark:bg-blue-300",
  cyan: "bg-cyan-600 dark:bg-cyan-300",
  pink: "bg-pink-600 dark:bg-pink-300",
  purple: "bg-purple-600 dark:bg-purple-300",
  gray: "bg-gray-600 dark:bg-gray-300",
  red: "bg-red-600 dark:bg-red-300",
  green: "bg-green-600 dark:bg-green-300",
  yellow: "bg-yellow-600 dark:bg-yellow-300",
  zinc: "bg-zinc-600 dark:bg-zinc-300",
  amber: "bg-amber-600 dark:bg-amber-300",
  lime: "bg-lime-600 dark:bg-lime-300",
  emerald: "bg-emerald-600 dark:bg-emerald-300",
  teal: "bg-teal-600 dark:bg-teal-300",
  sky: "bg-sky-600 dark:bg-sky-300",
  indigo: "bg-indigo-600 dark:bg-indigo-300",
  violet: "bg-violet-600 dark:bg-violet-300",
  fuchsia: "bg-fuchsia-600 dark:bg-fuchsia-300",
  rose: "bg-rose-600 dark:bg-rose-300",
};

export const categoryFillOnDarkColorMap: Record<CategoryColorKey, string> = {
  primary: "bg-zinc-50",
  orange: "bg-orange-300",
  blue: "bg-blue-300",
  cyan: "bg-cyan-300",
  pink: "bg-pink-300",
  purple: "bg-purple-300",
  gray: "bg-gray-300",
  red: "bg-red-300",
  green: "bg-green-300",
  yellow: "bg-yellow-300",
  zinc: "bg-zinc-300",
  amber: "bg-amber-300",
  lime: "bg-lime-300",
  emerald: "bg-emerald-300",
  teal: "bg-teal-300",
  sky: "bg-sky-300",
  indigo: "bg-indigo-300",
  violet: "bg-violet-300",
  fuchsia: "bg-fuchsia-300",
  rose: "bg-rose-300",
};

export const categoryBorderColorMap: Record<CategoryColorKey, string> = {
  primary: "border-primary/40",
  orange: "border-orange-600 dark:border-orange-300",
  blue: "border-blue-600 dark:border-blue-300",
  cyan: "border-cyan-600 dark:border-cyan-300",
  pink: "border-pink-600 dark:border-pink-300",
  purple: "border-purple-600 dark:border-purple-300",
  gray: "border-gray-600 dark:border-gray-300",
  red: "border-red-600 dark:border-red-300",
  green: "border-green-600 dark:border-green-300",
  yellow: "border-yellow-600 dark:border-yellow-300",
  zinc: "border-zinc-600 dark:border-zinc-300",
  amber: "border-amber-600 dark:border-amber-300",
  lime: "border-lime-600 dark:border-lime-300",
  emerald: "border-emerald-600 dark:border-emerald-300",
  teal: "border-teal-600 dark:border-teal-300",
  sky: "border-sky-600 dark:border-sky-300",
  indigo: "border-indigo-600 dark:border-indigo-300",
  violet: "border-violet-600 dark:border-violet-300",
  fuchsia: "border-fuchsia-600 dark:border-fuchsia-300",
  rose: "border-rose-600 dark:border-rose-300",
};
