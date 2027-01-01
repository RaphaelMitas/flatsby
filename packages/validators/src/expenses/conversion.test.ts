import { describe, expect, it } from "vitest";

import { isExchangeRateFinal, moneyText, moneyTextToCents } from "./conversion";

describe("isExchangeRateFinal", () => {
  it("keeps a rate fetched during its UTC day provisional", () => {
    expect(
      isExchangeRateFinal("2026-10-26", Date.parse("2026-10-26T23:59:59Z")),
    ).toBe(false);
  });

  it("treats a weekend rate fetched after the day as final", () => {
    expect(
      isExchangeRateFinal("2026-10-25", Date.parse("2026-10-27T08:00:00Z")),
    ).toBe(true);
  });
});

const byKey = (keys: string, max?: number) =>
  [...keys].reduce((text, key) => moneyText(text + key, max), "");

describe("money typed as text", () => {
  it.each([
    [",", "1.234,50", 123450],
    [",", "1.234", 123400],
    [",", "1.234.567,8", 123456780],
    [",", "47,3", 4730],
    [",", "12.50", 1250],
    [",", "0,5", 50],
    [".", "1,234.50", 123450],
    [".", "1.234,50", 123450],
    [".", "1,234", 123400],
    [".", "3,49", 349],
    [".", ".5", 50],
    [".", "", 0],
    [",", ",", 0],
    [".", "23.40.", 2340],
    [",", "23,40,", 2340],
    [",", "23,40.", 2340],
    [",", "12,5.", 1250],
    [".", "1.150,00", 115000],
    [",", "1,150.00", 115000],
    [".", "1.150", 115],
    [",", "1,150", 115],
    [".", "1.15,00", 115],
    [".", "1.150.000,5", 115000050],
    [",", "4,567+1,", 556],
    [",", "12+8,50", 2050],
    [",", "1.234,50+2+", 123650],
    [".", "3,49+2", 549],
    [".", "0.10+0.20", 30],
    [".", "+", 0],
  ] as const)(
    "with %s as decimal mark reads %s, pasted or key by key",
    (mark, typed, cents) => {
      expect(moneyTextToCents(byKey(typed), mark)).toBe(cents);
      expect(moneyTextToCents(moneyText(typed), mark)).toBe(cents);
    },
  );

  it.each([
    [",", "33.333", 3333],
    [".", "33,333", 3333],
    [",", "33,333", 3333],
    [",", "33.33,3", 3333],
    [".", "12.505+1,5", 1400],
    [",", "1000", 100000],
  ] as const)(
    "below a thousand, %s or not, both marks in %s are decimal",
    (mark, typed, cents) => {
      expect(moneyTextToCents(byKey(typed, 10_000), mark)).toBe(cents);
    },
  );

  it("keeps what is typed, key by key, and stops after two decimals", () => {
    expect(byKey("1.234,567")).toBe("1.234,56");
    expect(byKey("24,90")).toBe("24,90");
    expect(byKey("4,567+1,")).toBe("4,567+1,");
    expect(byKey("3++4")).toBe("3+4");
    expect(moneyText("€ 12.345 abc")).toBe("12.345");
  });
});
