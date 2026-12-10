import { describe, expect, it } from "vitest";

import { getSubcategoryGroup, subcategoriesOf } from "./categories";

const custom = "custom-3f9a1c2e";

describe("getSubcategoryGroup", () => {
  it("gives a built-in subcategory its group and a custom key itself", () => {
    expect(getSubcategoryGroup("coffee")).toBe("food-drinks");
    expect(getSubcategoryGroup(custom)).toBe(custom);
  });

  it("gives anything else other", () => {
    expect(getSubcategoryGroup(undefined)).toBe("other");
    expect(getSubcategoryGroup("food-drinks")).toBe("other");
    expect(getSubcategoryGroup("custom-nope")).toBe("other");
  });
});

describe("subcategoriesOf", () => {
  it("lists a built-in group's subcategories and a custom key alone", () => {
    expect(subcategoriesOf("gifts")).toEqual([
      "gift",
      "donation",
      "other-gifts",
    ]);
    expect(subcategoriesOf(custom)).toEqual([custom]);
    expect(subcategoriesOf("junk")).toEqual([]);
  });
});
