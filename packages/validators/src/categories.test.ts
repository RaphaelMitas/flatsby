import { describe, expect, it } from "vitest";

import { topCategories } from "./categories";

describe("topCategories", () => {
  it("walks the keys in the data, ties in built-in order, custom keys after", () => {
    expect(
      topCategories({
        "custom-3f9a1c2e": 4,
        other: 4,
        dairy: 4,
        produce: 9,
        snacks: 0,
        bakery: undefined,
      }),
    ).toEqual(["produce", "dairy", "other", "custom-3f9a1c2e"]);
  });

  it("stops at the limit", () => {
    expect(topCategories({ "custom-3f9a1c2e": 7, dairy: 2 }, 1)).toEqual([
      "custom-3f9a1c2e",
    ]);
  });
});
