import { describe, expect, it } from "vitest";

import { claimerName, itemClaimer } from "./shopping-list";

const members = [
  { id: 1, user: { name: "anna" } },
  { id: 2, user: { name: "Ben" } },
];

describe("itemClaimer", () => {
  it("names the claimer of an open item and marks your own claim", () => {
    expect(
      itemClaimer({ completed: false, claimedByGroupMemberId: 1 }, members, 1),
    ).toEqual({ name: "anna", initial: "A", mine: true });
    expect(
      itemClaimer({ completed: false, claimedByGroupMemberId: 2 }, members, 1),
    ).toMatchObject({ initial: "B", mine: false });
  });

  it("shows no claim on completed items", () => {
    expect(
      itemClaimer({ completed: true, claimedByGroupMemberId: 1 }, members, 1),
    ).toBeNull();
  });

  it("keeps a claim by a member that is not loaded yet as someone", () => {
    const claimer = itemClaimer(
      { completed: false, claimedByGroupMemberId: 9 },
      members,
      1,
    );
    expect(claimer).toEqual({ name: null, initial: "?", mine: false });
  });
});

describe("claimerName", () => {
  const t = (key: string) => key;

  it("says you for your own claim and the full name for others", () => {
    const anna = { name: "Anna Keller", initial: "A", mine: false };
    expect(claimerName(anna, t)).toBe("Anna Keller");
    expect(claimerName({ ...anna, mine: true }, t)).toBe(
      "shoppingList.item.you",
    );
    expect(claimerName({ ...anna, name: null }, t)).toBe(
      "shoppingList.item.someone",
    );
  });
});
