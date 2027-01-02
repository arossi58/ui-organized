import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import Fixture from "./NumberField.fixture.svelte";

/**
 * A NumberField shows and submits the number it is given (#390).
 *
 * The component hands Ark the value as text, and Ark reads that text as if it
 * were typed in the field's own locale and format. "0.25" in a percent field
 * was 0.25%, and "1299.5" under a German LocaleProvider was 12995. So the text
 * is written in that locale and format, as zag writes it.
 *
 * A parent that feeds each number straight back must still leave the typed
 * text alone, so "1." keeps its point and "1.2" does not become "$1.20".
 */
const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;
const EUR = { style: "currency", currency: "EUR" } as const;
const USD = { style: "currency", currency: "USD" } as const;

/** zag writes the box in an animation frame. */
const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 20));
};

async function mount(props: Record<string, unknown>) {
  const view = render(Fixture, { props });
  await settle();
  const form = view.container.querySelector("form")!;
  return {
    form,
    input: form.querySelector<HTMLInputElement>('[data-part="input"]')!,
    sent: () => new FormData(form).get("n"),
  };
}

/** French groups with a narrow no-break space and spaces the symbol with a no-break one. */
const flat = (text: string) => text.replace(/\s/gu, " ");

async function type(input: HTMLInputElement, text: string) {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

describe("NumberField writes the number it is given (#390)", () => {
  it("writes a percent as a percent, with no provider", async () => {
    const uncontrolled = await mount({ format: PERCENT, defaultValue: 0.25 });
    expect(uncontrolled.input.value).toBe("25%");
    expect(uncontrolled.sent()).toBe("0.25");
    expect(uncontrolled.input.getAttribute("aria-valuenow")).toBe("0.25");

    const controlled = await mount({ format: PERCENT, value: 0.25 });
    expect(controlled.input.value).toBe("25%");
    expect(controlled.sent()).toBe("0.25");
  });

  it.each([
    ["de-DE", "1.299,50 €"],
    ["fr-FR", "1 299,50 €"],
  ])("writes euros in %s under a LocaleProvider", async (locale, shown) => {
    for (const given of [{ defaultValue: 1299.5 }, { value: 1299.5 }]) {
      const { input, sent } = await mount({ locale, format: EUR, ...given });
      expect(flat(input.value)).toBe(shown);
      expect(sent()).toBe("1299.5");
    }
  });

  it("still writes a plain number as it is, in any locale", async () => {
    const { input, sent } = await mount({ locale: "de-DE", defaultValue: 1299.5 });
    expect(input.value).toBe("1299.5");
    expect(sent()).toBe("1299.5");
  });
});

describe("NumberField under a parent that feeds each number back", () => {
  it.each([
    ["en-US", ["1", "1.", "1.2"], "$1.20", USD, "$5.00"],
    ["de-DE", ["1", "1,", "1,2"], "1,20 €", EUR, "5,00 €"],
  ] as const)("leaves the typed text alone in %s", async (locale, steps, blurred, format, five) => {
    const { form, input, sent } = await mount({ locale, format, fed: true });
    input.focus();
    await settle();
    for (const text of steps) {
      await type(input, text);
      expect(input.value).toBe(text);
    }
    expect(sent()).toBe("1.2");

    input.blur();
    await settle();
    expect(flat(input.value)).toBe(blurred);
    expect(sent()).toBe("1.2");

    // A number the parent sets itself is written afresh.
    form.querySelector<HTMLButtonElement>("[data-testid=five]")!.click();
    await settle();
    expect(flat(input.value)).toBe(five);
    expect(sent()).toBe("5");
  });
});
