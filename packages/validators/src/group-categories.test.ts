import { describe, expect, it } from "vitest";

import type { CategoryRow } from "./group-categories";
import { categoryIds } from "./categories";
import {
  expenseCategoryGroups,
  expenseSubcategories,
  getSubcategoryGroup,
  subcategoriesOf,
} from "./expenses/categories";
import {
  categoryLabel,
  categoryReach,
  editCategoryInput,
  expenseCategoryHint,
  expenseCategoryLabel,
  filterableCategories,
  foldCategoryValue,
  hasCategoryChange,
  isCustomCategoryLimitReached,
  keepsStoredCategory,
  newCategoryInput,
  newCustomCategoryKey,
  newSubcategoryInput,
  noCategoryReach,
  resolveCategories,
  resolveExpenseCategories,
  resolveExpenseCategory,
  saveCategorySchema,
  savedCategoryLook,
  storedCategoryValue,
  subcategoriesOfGroup,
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
  parent: null,
  name: null,
  description: null,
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
      description: null,
      defaultDescription: "shoppingCategories.descriptions.produce",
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
      defaultDescription: null,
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
      isCustomCategoryLimitReached(
        "shopping",
        resolveCategories("shopping", rows),
      ),
    ).toBe(true);
    expect(
      isCustomCategoryLimitReached(
        "shopping",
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
  const known = categoryReach(
    "shopping",
    [row({ key: custom }), row({ key: "junk" })],
    "categories",
  );
  const none = noCategoryReach;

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
    expect(foldCategoryValue("expense", "coffee", none)).toBe("coffee");
  });

  it("reads the other kind's built-ins and junk as other", () => {
    expect(foldCategoryValue("shopping", "coffee", known)).toBe("other");
    expect(foldCategoryValue("expense", "dairy", known)).toBe("other");
    expect(foldCategoryValue("shopping", "junk", known)).toBe("other");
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

describe("what an app can read of a household's expense categories", () => {
  const underFood = "custom-000000f0";
  const underPets = "custom-000000f1";
  const orphan = "custom-000000f2";
  const rows = [
    row({ kind: "expense", key: custom, name: "Pets" }),
    row({ kind: "expense-sub", key: underFood, parent: "food-drinks" }),
    row({ kind: "expense-sub", key: underPets, parent: custom }),
    row({ kind: "expense-sub", key: orphan, parent: second }),
    row({ kind: "expense-sub", key: "coffee", name: "Kaffee" }),
  ];
  const fold = (support: Parameters<typeof categoryReach>[2], value: string) =>
    foldCategoryValue(
      "expense",
      value,
      categoryReach("expense", rows, support),
    );

  it("reads every category as itself in an app that knows subcategories", () => {
    for (const value of [custom, underFood, underPets, "coffee"])
      expect(fold("subcategories", value)).toBe(value);
  });

  it("reads a subcategory as the rest of its group in an app from before subcategories", () => {
    expect(fold("categories", custom)).toBe(custom);
    expect(fold("categories", underFood)).toBe("other-food-drinks");
    expect(fold("categories", underPets)).toBe(custom);
  });

  it("keeps a built-in group in an app from before custom categories", () => {
    expect(fold("none", underFood)).toBe("other-food-drinks");
    expect(fold("none", underPets)).toBe("other");
    expect(fold("none", custom)).toBe("other");
  });

  it("reads a subcategory whose group is gone as other", () => {
    expect(fold("subcategories", orphan)).toBe("other");
  });

  it("knows each subcategory's group whatever the app can read", () => {
    const { parents } = categoryReach("expense", rows, "none");

    expect([...parents]).toEqual([
      [underFood, "food-drinks"],
      [underPets, custom],
    ]);
    expect(getSubcategoryGroup(underFood, parents)).toBe("food-drinks");
    expect(getSubcategoryGroup(custom, parents)).toBe(custom);
    expect(subcategoriesOf(custom, parents)).toEqual([custom, underPets]);
    expect(subcategoriesOf("food-drinks", parents)).toContain(underFood);
  });

  it("keeps the stored subcategory when an older app sends back what it was shown", () => {
    const reach = categoryReach("expense", rows, "categories");

    expect(
      keepsStoredCategory("expense", "other-food-drinks", underFood, reach),
    ).toBe(true);
    expect(keepsStoredCategory("expense", custom, underPets, reach)).toBe(true);
    expect(keepsStoredCategory("expense", "coffee", underFood, reach)).toBe(
      false,
    );
  });
});

describe("expense categories", () => {
  const vet = "custom-000000a1";
  const oldToy = "custom-000000a2";
  const bakery = "custom-000000a3";
  const rows = [
    row({ kind: "expense", key: "transport", hidden: true }),
    row({ kind: "expense", key: "food-drinks", color: "lime" }),
    row({
      kind: "expense",
      key: custom,
      name: "Haustier",
      description: "Futter, Streu",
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
    row({
      kind: "expense-sub",
      key: "coffee",
      name: "Kaffee",
      description: "Bohnen, Café",
      icon: "cup-soda",
    }),
    row({ kind: "expense-sub", key: "bar", hidden: true }),
    row({
      kind: "expense-sub",
      key: bakery,
      parent: "food-drinks",
      name: "Bäcker",
      icon: "croissant",
    }),
    row({ kind: "expense-sub", key: vet, parent: custom, name: "Tierarzt" }),
    row({
      kind: "expense-sub",
      key: oldToy,
      parent: second,
      name: "Spielzeug",
    }),
  ];
  const categories = resolveExpenseCategories(rows);
  const t = (key: string, values?: Record<string, unknown>) =>
    values ? `${key}(${String(values.name)})` : key;

  it("resolves a built-in subcategory with its own icon and its group's colour", () => {
    expect(resolveExpenseCategory("groceries", categories)).toMatchObject({
      kind: "expense-sub",
      key: "groceries",
      name: null,
      defaultName: "expenseCategories.subcategories.groceries",
      description: null,
      icon: "shopping-cart",
      color: "lime",
      changed: false,
      group: { key: "food-drinks", color: "lime" },
    });
  });

  it("applies a household's name, description, icon and hidden to a built-in subcategory", () => {
    expect(resolveExpenseCategory("coffee", categories)).toMatchObject({
      name: "Kaffee",
      description: "Bohnen, Café",
      icon: "cup-soda",
      hidden: false,
      changed: true,
    });
    expect(resolveExpenseCategory("bar", categories)).toMatchObject({
      hidden: true,
      changed: true,
    });
  });

  it("puts a household's own subcategory in its group, before the rest of the group", () => {
    const food = subcategoriesOfGroup(categories, "food-drinks");

    expect(food.map(({ key }) => key).slice(-2)).toEqual([
      bakery,
      "other-food-drinks",
    ]);
    expect(resolveExpenseCategory(bakery, categories)).toMatchObject({
      kind: "expense-sub",
      name: "Bäcker",
      icon: "croissant",
      color: "lime",
      builtin: false,
      group: { key: "food-drinks" },
    });
  });

  it("files a custom group's own key as the rest of that group once it has subcategories", () => {
    const pets = resolveExpenseCategory(custom, categories);

    expect(pets).toMatchObject({
      kind: "expense",
      key: custom,
      icon: "paw-print",
      restOfGroup: true,
      group: { key: custom, builtin: false, color: "amber" },
    });
    expect(expenseCategoryLabel(pets, t)).toBe(
      "expenseCategories.otherOf(Haustier)",
    );
    expect(expenseCategoryHint(pets, t)).toBe("Futter, Streu");
    expect(
      subcategoriesOfGroup(categories, custom).map(({ key }) => key),
    ).toEqual([vet]);
  });

  it("keeps a custom group without visible subcategories a plain category", () => {
    const plain = resolveExpenseCategories([
      row({ kind: "expense", key: custom, name: "Haustier" }),
      row({ kind: "expense-sub", key: vet, parent: custom, hidden: true }),
    ]);
    const pets = resolveExpenseCategory(custom, plain);

    expect(pets.restOfGroup).toBe(false);
    expect(expenseCategoryLabel(pets, t)).toBe("Haustier");
    expect(expenseCategoryHint(pets, t)).toBeNull();
  });

  it("hints a subcategory with its description, or else its group", () => {
    expect(
      expenseCategoryHint(resolveExpenseCategory("coffee", categories), t),
    ).toBe("Bohnen, Café");
    expect(
      expenseCategoryHint(resolveExpenseCategory(vet, categories), t),
    ).toBe("Haustier");
  });

  it("resolves an unknown value as other", () => {
    for (const value of ["junk", "custom-0badf00d", "dairy"]) {
      expect(resolveExpenseCategory(value, categories)).toMatchObject({
        kind: "expense",
        key: "other",
        defaultName: "expenseCategories.groups.other",
        icon: "circle-question-mark",
        restOfGroup: false,
        group: { key: "other" },
      });
    }
    expect(resolveExpenseCategory("junk", []).group.key).toBe("other");
  });

  it("gives other no subcategories", () => {
    const withStray = resolveExpenseCategories([
      row({ kind: "expense-sub", key: vet, parent: "other", name: "Stray" }),
    ]);

    expect(subcategoriesOfGroup(withStray, "other")).toEqual([]);
    expect(resolveExpenseCategory(vet, withStray).key).toBe("other");
  });

  it("offers visible subcategories of visible groups, other last", () => {
    const offered = visibleExpenseCategories(categories).map(({ key }) => key);

    expect(offered).not.toContain("taxi");
    expect(offered).not.toContain(second);
    expect(offered).not.toContain(oldToy);
    expect(offered.slice(0, 6)).toEqual([
      "restaurant",
      "coffee",
      "groceries",
      "fast-food",
      bakery,
      "other-food-drinks",
    ]);
    expect(offered.slice(-3)).toEqual([vet, custom, "other"]);
  });

  it("offers every built-in subcategory to a group without rows", () => {
    expect(
      visibleExpenseCategories(resolveExpenseCategories([])).map(
        ({ key }) => key,
      ),
    ).toEqual(expenseSubcategories.map(({ id }) => id));
  });

  it("stands a custom subcategory in as a real subcategory of its built-in group", () => {
    for (const parent of expenseCategoryGroups) {
      const { standIns } = categoryReach(
        "expense",
        [row({ kind: "expense-sub", key: custom, parent })],
        "categories",
      );
      expect(getSubcategoryGroup(standIns.get(custom) ?? "")).toBe(parent);
    }
  });
});

describe("saving a subcategory", () => {
  const subcategory = {
    groupId: 1,
    kind: "expense-sub",
    key: custom,
    parent: "food-drinks",
    name: "Bäcker",
    icon: "croissant",
  };
  const parses = (input: Record<string, unknown>) =>
    saveCategorySchema.safeParse(input).success;

  it("takes a group to belong to, built-in or custom, but not other", () => {
    expect(parses(subcategory)).toBe(true);
    expect(parses({ ...subcategory, parent: second })).toBe(true);
    expect(parses({ ...subcategory, parent: "other" })).toBe(false);
    expect(parses({ ...subcategory, parent: "coffee" })).toBe(false);
  });

  it("takes no colour, and no group on anything but a custom subcategory", () => {
    expect(parses({ ...subcategory, color: "teal" })).toBe(false);
    expect(parses({ ...subcategory, key: "coffee" })).toBe(false);
    expect(parses({ ...save, parent: "food-drinks" })).toBe(false);
  });

  it("edits a built-in subcategory, but not the other one", () => {
    const coffee = { groupId: 1, kind: "expense-sub", key: "coffee" };

    expect(parses({ ...coffee, name: "Kaffee", icon: "cup-soda" })).toBe(true);
    expect(parses({ ...coffee, key: "other", name: "Rest" })).toBe(false);
    expect(parses({ ...coffee, key: "food-drinks", name: "Essen" })).toBe(
      false,
    );
  });

  it("limits a description to 80 characters and trims it", () => {
    const parsed = saveCategorySchema.parse({
      ...subcategory,
      description: "  Brot, Brötchen  ",
    });

    expect(parsed.description).toBe("Brot, Brötchen");
    expect(parses({ ...subcategory, description: "x".repeat(80) })).toBe(true);
    expect(parses({ ...subcategory, description: "x".repeat(81) })).toBe(false);
    expect(parses({ ...subcategory, description: "   " })).toBe(false);
    expect(parses({ ...subcategory, description: null })).toBe(true);
  });

  it("describes anything that can be picked, so not a built-in expense group", () => {
    const group = { groupId: 1, kind: "expense", name: "Essen" };

    expect(parses({ ...save, description: "Shampoo" })).toBe(true);
    expect(parses({ ...group, key: "other", description: "Rest" })).toBe(true);
    expect(parses({ ...group, key: "food-drinks", description: "x" })).toBe(
      false,
    );
  });

  it("stores a description as given and a cleared one as null", () => {
    const edit = { kind: "expense-sub" as const, key: "coffee" };

    expect(savedCategoryLook({ ...edit, description: "Bohnen" })).toEqual({
      description: "Bohnen",
    });
    expect(savedCategoryLook({ ...edit, description: null })).toEqual({
      description: null,
    });
    expect(savedCategoryLook({ ...edit, icon: "coffee" })).toEqual({
      icon: null,
    });
  });

  it("is refused at 20 visible subcategories of the household's own in one group", () => {
    const own = Array.from({ length: 20 }, (_, index) =>
      row({
        kind: "expense-sub",
        key: `custom-${index.toString(16).padStart(8, "0")}`,
        parent: "food-drinks",
      }),
    );
    const food = subcategoriesOfGroup(
      resolveExpenseCategories(own),
      "food-drinks",
    );

    expect(isCustomCategoryLimitReached("expense-sub", food)).toBe(true);
    expect(
      isCustomCategoryLimitReached(
        "expense-sub",
        food.filter(({ key }) => key !== own[0]?.key),
      ),
    ).toBe(false);
    expect(newSubcategoryInput(1, "food-drinks")).toMatchObject({
      kind: "expense-sub",
      parent: "food-drinks",
      icon: "tag",
    });
  });
});
