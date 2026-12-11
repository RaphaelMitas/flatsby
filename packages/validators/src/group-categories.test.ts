import { describe, expect, it } from "vitest";

import type { CategoryRow } from "./group-categories";
import { categoryIds } from "./categories";
import {
  expenseCategoryGroups,
  expenseSubcategories,
} from "./expenses/categories";
import {
  categoryLabel,
  editCategoryInput,
  filterableCategories,
  foldCategoryValue,
  hasCategoryChange,
  isCustomCategoryLimitReached,
  keepsStoredCategory,
  newCategoryInput,
  newCustomCategoryKey,
  resolveCategories,
  resolveExpenseCategory,
  saveCategorySchema,
  savedCategoryLook,
  storedCategoryValue,
  visibleExpenseCategories,
} from "./group-categories";

const custom = "custom-3f9a1c2e";
const second = "custom-0000beef";

const save = {
  groupId: 1,
  kind: "shopping",
  key: custom,
  name: "Drogerie",
  icon: "spray-can",
  color: "teal",
  hidden: false,
};

const row = (overrides: Partial<CategoryRow>): CategoryRow => ({
  kind: "shopping",
  key: custom,
  name: null,
  icon: null,
  color: null,
  hidden: false,
  ...overrides,
});

describe("resolveCategories", () => {
  it("gives a group without rows today's built-ins in today's order", () => {
    const shopping = resolveCategories("shopping", []);
    expect(shopping.map(({ key }) => key)).toEqual([...categoryIds]);
    expect(shopping[0]).toEqual({
      kind: "shopping",
      key: "produce",
      name: null,
      defaultName: "shoppingCategories.names.produce",
      description: "shoppingCategories.descriptions.produce",
      icon: "carrot",
      color: "green",
      hidden: false,
      builtin: true,
      changed: false,
    });

    const expense = resolveCategories("expense", []);
    expect(expense.map(({ key }) => key)).toEqual([...expenseCategoryGroups]);
    expect(expense.find(({ key }) => key === "transport")).toMatchObject({
      defaultName: "expenseCategories.groups.transport",
      description: null,
      icon: "car",
      color: "blue",
    });
  });

  it("applies an override of name, icon, colour and hidden", () => {
    const dairy = resolveCategories("shopping", [
      row({
        key: "dairy",
        name: "Käse",
        icon: "egg",
        color: "amber",
        hidden: true,
      }),
    ]).find(({ key }) => key === "dairy");

    expect(dairy).toMatchObject({
      name: "Käse",
      defaultName: "shoppingCategories.names.dairy",
      icon: "egg",
      color: "amber",
      hidden: true,
      builtin: true,
      changed: true,
    });
  });

  it("appends custom categories in row order before other", () => {
    const keys = resolveCategories("shopping", [
      row({ key: second, name: "Drogerie", icon: "spray-can", color: "teal" }),
      row({ key: custom, name: "Baumarkt", icon: "hammer", color: "sky" }),
    ]).map(({ key }) => key);

    expect(keys.slice(-3)).toEqual([second, custom, "other"]);
    expect(keys).toHaveLength(categoryIds.length + 2);
  });

  it("falls back on an icon or colour this bundle does not know", () => {
    const resolved = resolveCategories("shopping", [
      row({ key: "dairy", icon: "hologram", color: "ultraviolet" }),
      row({ key: custom, name: "Neu", icon: "hologram", color: "ultraviolet" }),
    ]);

    expect(resolved.find(({ key }) => key === "dairy")).toMatchObject({
      icon: "milk",
      color: "blue",
      changed: false,
    });
    expect(resolved.find(({ key }) => key === custom)).toMatchObject({
      name: "Neu",
      defaultName: null,
      icon: "circle-off",
      color: "zinc",
      builtin: false,
    });
  });

  it("ignores rows of the other kind and keys that are neither built-in nor custom", () => {
    const resolved = resolveCategories("shopping", [
      row({ kind: "expense", key: "dairy", name: "Nope" }),
      row({ kind: "expense", key: custom, name: "Nope" }),
      row({ key: "custom-xyz", name: "Junk" }),
      row({ key: "transport", name: "Junk" }),
    ]);

    expect(resolved).toEqual(resolveCategories("shopping", []));
  });

  it("marks a built-in row that matches the defaults as unchanged", () => {
    const [produce] = resolveCategories("shopping", [
      row({ key: "produce", icon: "carrot", color: "green" }),
    ]);
    expect(produce?.changed).toBe(false);
  });
});

describe("categoryLabel", () => {
  const t = (key: string) => `t:${key}`;

  it("prefers the literal name and translates a built-in otherwise", () => {
    const [produce] = resolveCategories("shopping", []);
    if (!produce) throw new Error("produce is a built-in");
    expect(categoryLabel(produce, t)).toBe(
      "t:shoppingCategories.names.produce",
    );
    expect(categoryLabel({ ...produce, name: "Obst" }, t)).toBe("Obst");
  });
});

describe("saveCategorySchema", () => {
  const issues = (input: object) =>
    saveCategorySchema
      .safeParse({ ...save, ...input })
      .error?.issues.map(({ path }) => path.join("."));

  it("accepts a complete custom category and trims its name", () => {
    expect(
      saveCategorySchema.parse({ ...save, name: "  Drogerie " }).name,
    ).toBe("Drogerie");
  });

  it("requires name, icon and colour for a custom category", () => {
    expect(issues({ name: null, icon: null, color: null })).toEqual([
      "name",
      "icon",
      "color",
    ]);
    expect(issues({ name: "   " })).toEqual(["name"]);
    expect(issues({ name: "x".repeat(31) })).toEqual(["name"]);
  });

  it("takes only built-in keys of the same kind or custom-shaped keys", () => {
    expect(issues({ key: "dairy", name: null, icon: null, color: null })).toBe(
      undefined,
    );
    expect(issues({ key: "transport" })).toEqual(["key"]);
    expect(issues({ key: "custom-XYZ" })).toEqual(["key"]);
    expect(
      issues({ kind: "expense", key: "transport", icon: null }),
    ).toBeUndefined();
  });

  it("never gives a built-in expense group an icon", () => {
    expect(issues({ kind: "expense", key: "transport" })).toEqual(["icon"]);
    expect(issues({ kind: "expense", key: custom })).toBeUndefined();
  });

  it("does not let other be hidden", () => {
    expect(
      issues({
        key: "other",
        name: null,
        icon: null,
        color: null,
        hidden: true,
      }),
    ).toEqual(["hidden"]);
  });

  it("rejects an icon outside the catalog and the reserved primary colour", () => {
    expect(issues({ icon: "trash" })).toEqual(["icon"]);
    expect(issues({ color: "primary" })).toEqual(["color"]);
  });
});

describe("what a save stores", () => {
  it("keeps the stored icon and colour when the form never touched them", () => {
    const { icon: _icon, color: _color, ...untouched } = save;

    expect(savedCategoryLook(saveCategorySchema.parse(untouched))).toEqual({
      name: "Drogerie",
      hidden: false,
    });
  });

  it("stores a built-in's own icon or colour as no override", () => {
    const input = saveCategorySchema.parse({
      ...save,
      key: "dairy",
      name: null,
      icon: "milk",
      color: "teal",
    });

    expect(savedCategoryLook(input)).toEqual({
      name: null,
      hidden: false,
      icon: null,
      color: "teal",
    });
  });
});

describe("an edit", () => {
  it("has nothing to save until a field is touched", () => {
    const [dairy] = resolveCategories("shopping", []).filter(
      ({ key }) => key === "dairy",
    );
    const untouched = dairy && editCategoryInput(1, dairy);

    expect(untouched && hasCategoryChange(untouched)).toBe(false);
    expect(untouched && hasCategoryChange({ ...untouched, name: null })).toBe(
      true,
    );
  });
});

describe("the shopping filter", () => {
  it("drops a hidden category unless it still has items or is selected", () => {
    const categories = resolveCategories("shopping", [
      row({ key: "dairy", hidden: true }),
      row({ key: "bakery", hidden: true }),
      row({ key: "snacks", hidden: true }),
    ]);
    const keys = filterableCategories(categories, { dairy: 2 }, "bakery").map(
      ({ key }) => key,
    );

    expect(keys).toEqual(categoryIds.filter((id) => id !== "snacks"));
  });
});

describe("a new category", () => {
  it("opens with an icon and a colour no visible category uses", () => {
    const categories = resolveCategories("shopping", []);
    const input = newCategoryInput(1, "shopping", categories);

    expect(input.icon).toBe("tag");
    expect(categories.map(({ color }) => color)).not.toContain(input.color);
    expect(
      saveCategorySchema.safeParse({ ...input, name: "Drogerie" }).success,
    ).toBe(true);
  });

  it("is refused at 30 visible custom categories, hidden ones aside", () => {
    const rows = Array.from({ length: 30 }, (_, index) =>
      row({ key: `custom-${index.toString(16).padStart(8, "0")}` }),
    );
    const [first, ...rest] = rows;

    expect(
      isCustomCategoryLimitReached(resolveCategories("shopping", rows)),
    ).toBe(true);
    expect(
      isCustomCategoryLimitReached(
        resolveCategories("shopping", [
          ...rest,
          row({ ...first, hidden: true }),
        ]),
      ),
    ).toBe(false);
  });
});

describe("newCustomCategoryKey", () => {
  it("makes keys that save as custom", () => {
    const key = newCustomCategoryKey();
    expect(key).toMatch(/^custom-[0-9a-f]{8}$/);
    expect(saveCategorySchema.safeParse({ ...save, key }).success).toBe(true);
  });
});

describe("stored category values", () => {
  const known = new Set([custom]);
  const none = new Set<string>();

  it("stores built-ins of the kind and custom-shaped keys as sent", () => {
    expect(storedCategoryValue("shopping", "dairy")).toBe("dairy");
    expect(storedCategoryValue("shopping", custom)).toBe(custom);
    expect(storedCategoryValue("expense", "coffee")).toBe("coffee");
    expect(storedCategoryValue("expense", custom)).toBe(custom);
  });

  it("stores anything else as other, including the other kind's keys", () => {
    expect(storedCategoryValue("shopping", "coffee")).toBe("other");
    expect(storedCategoryValue("shopping", "ai-auto-select")).toBe("other");
    expect(storedCategoryValue("expense", "dairy")).toBe("other");
    expect(storedCategoryValue("expense", "food-drinks")).toBe("other");
    expect(storedCategoryValue("expense", "custom-nope")).toBe("other");
  });

  it("reads a custom key as itself only when the group has a row for it", () => {
    expect(foldCategoryValue("shopping", custom, known)).toBe(custom);
    expect(foldCategoryValue("shopping", custom, none)).toBe("other");
    expect(foldCategoryValue("shopping", second, known)).toBe("other");
    expect(foldCategoryValue("expense", custom, known)).toBe(custom);
    expect(foldCategoryValue("expense", "coffee", none)).toBe("coffee");
  });

  it("reads the other kind's built-ins and junk as other", () => {
    expect(foldCategoryValue("shopping", "coffee", known)).toBe("other");
    expect(foldCategoryValue("expense", "dairy", known)).toBe("other");
    expect(foldCategoryValue("expense", "junk", new Set(["junk"]))).toBe(
      "other",
    );
  });

  it("keeps a stored key the client was shown as other", () => {
    expect(keepsStoredCategory("shopping", "other", custom, none)).toBe(true);
    expect(keepsStoredCategory("shopping", "other", "coffee", known)).toBe(
      true,
    );
    expect(keepsStoredCategory("expense", "other", "dairy", known)).toBe(true);
  });

  it("overwrites a stored key the client could see", () => {
    expect(keepsStoredCategory("shopping", "other", custom, known)).toBe(false);
    expect(keepsStoredCategory("shopping", "other", "dairy", none)).toBe(false);
    expect(keepsStoredCategory("shopping", "dairy", custom, none)).toBe(false);
    expect(keepsStoredCategory("shopping", "other", "other", none)).toBe(false);
    expect(keepsStoredCategory("expense", "other", "coffee", none)).toBe(false);
  });
});

describe("expense categories", () => {
  const groups = resolveCategories("expense", [
    row({ kind: "expense", key: "transport", hidden: true }),
    row({ kind: "expense", key: "food-drinks", color: "lime" }),
    row({
      kind: "expense",
      key: custom,
      name: "Haustier",
      icon: "paw-print",
      color: "amber",
    }),
    row({
      kind: "expense",
      key: second,
      name: "Alt",
      icon: "box",
      color: "rose",
      hidden: true,
    }),
  ]);

  it("resolves a built-in subcategory with its own icon and its group's colour", () => {
    expect(resolveExpenseCategory("coffee", groups)).toMatchObject({
      key: "coffee",
      name: null,
      defaultName: "expenseCategories.subcategories.coffee",
      icon: "coffee",
      group: { key: "food-drinks", color: "lime" },
    });
  });

  it("resolves a custom key as its own group", () => {
    expect(resolveExpenseCategory(custom, groups)).toMatchObject({
      key: custom,
      name: "Haustier",
      defaultName: null,
      icon: "paw-print",
      group: { key: custom, builtin: false, color: "amber" },
    });
  });

  it("resolves an unknown value as the other subcategory", () => {
    for (const value of ["junk", "custom-0badf00d", "dairy"]) {
      expect(resolveExpenseCategory(value, groups)).toMatchObject({
        key: "other",
        defaultName: "expenseCategories.subcategories.other",
        icon: "circle-question-mark",
        group: { key: "other" },
      });
    }
    expect(resolveExpenseCategory("junk", []).group.key).toBe("other");
  });

  it("offers the subcategories of visible groups and visible custom categories, other last", () => {
    const offered = visibleExpenseCategories(groups).map(({ key }) => key);

    expect(offered).not.toContain("taxi");
    expect(offered).not.toContain(second);
    expect(offered.slice(0, 6)).toEqual([
      "restaurant",
      "coffee",
      "bar",
      "groceries",
      "fast-food",
      "other-food-drinks",
    ]);
    expect(offered.slice(-2)).toEqual([custom, "other"]);
  });

  it("offers every built-in subcategory to a group without rows", () => {
    expect(
      visibleExpenseCategories(resolveCategories("expense", [])).map(
        ({ key }) => key,
      ),
    ).toEqual(expenseSubcategories.map(({ id }) => id));
  });
});
