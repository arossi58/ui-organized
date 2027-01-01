// @vitest-environment jsdom
/**
 * A NumberField shows and submits the number it is given (#390).
 *
 * The wrapper hands Ark the value as text, and Ark reads that text as if it
 * were typed in the field's own locale and format. "0.25" in a percent field
 * was 0.25%, and "1299.5" under a German LocaleProvider was 12995. So the text
 * is written in that locale and format, as zag writes it.
 *
 * A parent that feeds each number straight back must still leave the typed
 * text alone, so "1." keeps its point and "1.2" does not become "$1.20".
 */
import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { LocaleProvider } from "@ark-ui/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { NumberField } from "./index.js";
import { registerIconSet } from "../../icons/registry.js";

const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;
const EUR = { style: "currency", currency: "EUR" } as const;
const USD = { style: "currency", currency: "USD" } as const;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

const mounted: Root[] = [];
afterEach(() => {
  for (const root of mounted.splice(0)) act(() => root.unmount());
  document.body.innerHTML = "";
});

function inForm(ui: ReactNode): HTMLFormElement {
  const form = document.body.appendChild(document.createElement("form"));
  const root = createRoot(form);
  act(() => root.render(ui));
  mounted.push(root);
  return form;
}

const input = (form: HTMLFormElement) =>
  form.querySelector<HTMLInputElement>('[data-part="input"]')!;
const sent = (form: HTMLFormElement) => new FormData(form).get("n");
/** French groups with a narrow no-break space and spaces the symbol with a no-break one. */
const flat = (text: string) => text.replace(/\s/gu, " ");

/** zag writes the box in an animation frame. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

async function type(form: HTMLFormElement, text: string) {
  const box = input(form);
  await act(async () => {
    box.value = text;
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await settle();
}

describe("NumberField writes the number it is given (#390)", () => {
  it("writes a percent as a percent, with no provider", () => {
    const uncontrolled = inForm(
      <NumberField name="n" label="Rate" format={PERCENT} defaultValue={0.25} formValue="data" />,
    );
    expect(input(uncontrolled).value).toBe("25%");
    expect(sent(uncontrolled)).toBe("0.25");
    expect(input(uncontrolled).getAttribute("aria-valuenow")).toBe("0.25");

    const controlled = inForm(
      <NumberField name="n" label="Rate" format={PERCENT} value={0.25} formValue="data" />,
    );
    expect(input(controlled).value).toBe("25%");
    expect(sent(controlled)).toBe("0.25");
  });

  it.each([
    ["de-DE", "1.299,50 €"],
    ["fr-FR", "1 299,50 €"],
  ])("writes euros in %s under a LocaleProvider", (locale, shown) => {
    for (const given of [{ defaultValue: 1299.5 }, { value: 1299.5 }]) {
      const form = inForm(
        <LocaleProvider locale={locale}>
          <NumberField name="n" label="Price" format={EUR} formValue="data" {...given} />
        </LocaleProvider>,
      );
      expect(flat(input(form).value)).toBe(shown);
      expect(sent(form)).toBe("1299.5");
    }
  });

  it("still writes a plain number as it is, in any locale", () => {
    const form = inForm(
      <LocaleProvider locale="de-DE">
        <NumberField name="n" label="Count" defaultValue={1299.5} formValue="data" />
      </LocaleProvider>,
    );
    expect(input(form).value).toBe("1299.5");
    expect(sent(form)).toBe("1299.5");
  });
});

describe("NumberField under a parent that feeds each number back", () => {
  function Fed({ start, format }: { start: number | null; format: Intl.NumberFormatOptions }) {
    const [value, setValue] = useState<number | null>(start);
    return (
      <>
        <NumberField
          name="n"
          label="Price"
          format={format}
          value={value}
          onValueChange={setValue}
          formValue="data"
        />
        <button type="button" data-testid="five" onClick={() => setValue(5)}>
          Five
        </button>
      </>
    );
  }

  it.each([
    ["en-US", ["1", "1.", "1.2"], "$1.20", USD],
    ["de-DE", ["1", "1,", "1,2"], "1,20 €", EUR],
  ] as const)("leaves the typed text alone in %s", async (locale, steps, blurred, format) => {
    const form = inForm(
      <LocaleProvider locale={locale}>
        <Fed start={null} format={format} />
      </LocaleProvider>,
    );
    const box = input(form);
    act(() => box.focus());
    for (const text of steps) {
      await type(form, text);
      expect(box.value).toBe(text);
    }
    expect(sent(form)).toBe("1.2");

    act(() => box.blur());
    await settle();
    expect(flat(box.value)).toBe(blurred);
    expect(sent(form)).toBe("1.2");

    // A number the parent sets itself is written afresh.
    act(() => form.querySelector<HTMLButtonElement>("[data-testid=five]")!.click());
    await settle();
    expect(flat(box.value)).toBe(locale === "en-US" ? "$5.00" : "5,00 €");
    expect(sent(form)).toBe("5");
  });
});
