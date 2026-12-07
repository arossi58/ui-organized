import { describe, it, expect } from "vitest";
import { formatFileSize } from "./Attachment.styles.js";

describe("formatFileSize", () => {
  /** Intl's short `byte` unit reads "70 byte" in English, whatever the number. */
  it("writes bytes as a number and B", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1)).toBe("1 B");
    expect(formatFileSize(70)).toBe("70 B");
    expect(formatFileSize(999)).toBe("999 B");
  });

  it("goes to kilobytes at 1000, to three significant figures", () => {
    expect(formatFileSize(1000)).toBe("1 kB");
    expect(formatFileSize(1536)).toBe("1.54 kB");
    expect(formatFileSize(1_500_000)).toBe("1.5 MB");
  });

  it("formats the number for the locale", () => {
    expect(formatFileSize(999, "de-DE")).toBe("999 B");
    expect(formatFileSize(1536, "de-DE")).toBe("1,54 kB");
  });

  it("returns nothing for a size that is not a number", () => {
    expect(formatFileSize(Number.NaN)).toBe("");
  });
});
