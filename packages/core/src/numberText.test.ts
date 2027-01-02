import { describe, expect, it } from "vitest";
import { createNumberFieldText, numberText } from "./numberText.js";

const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;
const EUR = { style: "currency", currency: "EUR" } as const;
const USD = { style: "currency", currency: "USD" } as const;
/** French groups with a narrow no-break space and spaces the symbol with a no-break one. */
const flat = (text: string) => text.replace(/\s/gu, " ");

describe("numberText", () => {
  it("writes a number in the field's own format and locale (#390)", () => {
    expect(numberText(0.25, "en-US", PERCENT)).toBe("25%");
    expect(numberText(1299.5, "en-US", EUR)).toBe("€1,299.50");
    expect(flat(numberText(1299.5, "de-DE", EUR))).toBe("1.299,50 €");
    expect(flat(numberText(1299.5, "fr-FR", EUR))).toBe("1 299,50 €");
  });

  it("writes a number with no format as it is, in any locale", () => {
    expect(numberText(1299.5, "de-DE")).toBe("1299.5");
    expect(numberText(-3, "fr-FR")).toBe("-3");
  });

  it("writes no number as empty", () => {
    expect(numberText(null, "en-US", USD)).toBe("");
    expect(numberText(undefined, "en-US")).toBe("");
    expect(numberText(Number.NaN, "en-US", USD)).toBe("");
  });
});

describe("createNumberFieldText", () => {
  it("writes a number it has not seen in the field's format", () => {
    const field = createNumberFieldText();
    expect(flat(field.text(1299.5, "de-DE", EUR))).toBe("1.299,50 €");
    expect(field.text(null, "de-DE", EUR)).toBe("");
  });

  it("keeps the typed text when the number comes straight back", () => {
    const field = createNumberFieldText();
    field.text(null, "en-US", USD);
    field.report("1", 1, "en-US", USD);
    expect(field.text(1, "en-US", USD)).toBe("1");
    // "1." is still 1, so nothing new is handed over and the box keeps its point.
    field.report("1.", 1, "en-US", USD);
    expect(field.text(1, "en-US", USD)).toBe("1");
    field.report("1.2", 1.2, "en-US", USD);
    expect(field.text(1.2, "en-US", USD)).toBe("1.2");
    // No number comes back as no number: a lone "-" stays.
    field.report("-", Number.NaN, "en-US", USD);
    expect(field.text(null, "en-US", USD)).toBe("-");
  });

  it("writes the number afresh when it differs from what the box reads as", () => {
    const field = createNumberFieldText();
    field.text(1, "en-US", USD);
    field.report("1.", 1, "en-US", USD);
    expect(field.text(3, "en-US", USD)).toBe("$3.00");
    // The box now holds "$3.00", not "1.", so 1 is written afresh too.
    expect(field.text(1, "en-US", USD)).toBe("$1.00");
  });

  it("keeps what it last handed over while the number stays the same", () => {
    // A parent that answers a key a render late still sends the old number
    // first. Nothing new is written, so the typed text is not overwritten.
    const field = createNumberFieldText();
    expect(field.text(1.1, "en-US", USD)).toBe("$1.10");
    field.report("1.12", 1.12, "en-US", USD);
    expect(field.text(1.1, "en-US", USD)).toBe("$1.10");
    expect(field.text(1.12, "en-US", USD)).toBe("1.12");
  });

  it("writes the text again in a new locale or format", () => {
    const field = createNumberFieldText();
    field.text(1299.5, "en-US", EUR);
    field.report("1299.5", 1299.5, "en-US", EUR);
    expect(flat(field.text(1299.5, "de-DE", EUR))).toBe("1.299,50 €");
    expect(flat(field.text(1299.5, "de-DE", USD))).toBe("1.299,50 $");
  });
});
