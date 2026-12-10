import { describe, expect, it } from "vitest";

import { canToggleClaim, itemClaimer } from "./shopping-list";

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

  it("keeps a claim by a member that is not loaded yet, so nobody can claim over it", () => {
    const claimer = itemClaimer(
      { completed: false, claimedByGroupMemberId: 9 },
      members,
      1,
    );
    expect(claimer).toEqual({ name: null, initial: "?", mine: false });
    expect(canToggleClaim({ completed: false }, claimer, 1)).toBe(false);
  });
});
