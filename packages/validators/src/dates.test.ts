import { afterEach, describe, expect, it, vi } from "vitest";

import { formatDateShort, omitYearForAYear } from "./dates";

describe("formatDateShort", () => {
  afterEach(() => void vi.useRealTimers());

  it("leaves out the year for the last twelve months when asked to", () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 2, 12) });
    const short = (date: Date) => formatDateShort(date, "en", omitYearForAYear);
    expect(short(new Date(2026, 11, 30))).toBe("Dec 30");
    expect(short(new Date(2026, 0, 3))).toBe("Jan 3");
    expect(short(new Date(2026, 0, 1))).toBe("Jan 1, 2026");
    expect(formatDateShort(new Date(2026, 11, 30), "en")).toBe("Dec 30, 2026");
  });
});
