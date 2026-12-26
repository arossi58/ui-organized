// @vitest-environment jsdom
/**
 * What a form receives from the inputs that keep their value in a hidden input.
 *
 * - `formValue="data"` (NumberField, DatePicker, Combobox, TagsInput) sends the
 *   value itself rather than the text the field shows.
 * - An unrated RatingGroup sends an empty value, so `required` blocks it.
 * - A required SignaturePad is checked at all: Ark's input was read-only, which
 *   takes it out of validation.
 * - The hidden inputs of TagsInput, RatingGroup, SignaturePad and Editable are
 *   visually hidden, not `hidden`, so the browser can focus an empty required
 *   one to say why the submit was blocked, and that focus moves on to the part
 *   a person uses.
 *
 * The browser half, a real submit blocked with focus moved, is the parity
 * harness's forms spec.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Combobox } from "./components/Combobox/index.js";
import { DatePicker } from "./components/DatePicker/index.js";
import { Editable } from "./components/Editable/index.js";
import { NumberField } from "./components/NumberField/index.js";
import { RatingGroup } from "./components/RatingGroup/index.js";
import { SignaturePad } from "./components/SignaturePad/index.js";
import { TagsInput } from "./components/TagsInput/index.js";
import { registerIconSet } from "./icons/registry.js";

const FRUIT = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];
const PRICE = { style: "currency", currency: "USD" } as const;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  (globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
    escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
  };
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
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

const entries = (form: HTMLFormElement) => [...new FormData(form)];

describe('formValue="data"', () => {
  it("NumberField sends the number, not the formatted text", () => {
    const text = inForm(
      <NumberField name="price" label="Price" format={PRICE} defaultValue={1299.5} />,
    );
    expect(entries(text)).toEqual([["price", "$1,299.50"]]);
    const data = inForm(
      <NumberField
        name="price"
        label="Price"
        format={PRICE}
        defaultValue={1299.5}
        formValue="data"
      />,
    );
    expect(entries(data)).toEqual([["price", "1299.5"]]);
    const empty = inForm(<NumberField name="price" label="Price" formValue="data" />);
    expect(entries(empty)).toEqual([["price", ""]]);
  });

  it("DatePicker sends ISO dates, one entry each", () => {
    const text = inForm(
      <DatePicker name="when" label="Date" locale="en-US" defaultValue={["2026-03-14"]} />,
    );
    expect(entries(text)).toEqual([["when", "03/14/2026"]]);
    const data = inForm(
      <DatePicker
        name="when"
        label="Date"
        locale="en-US"
        defaultValue={["2026-03-14"]}
        formValue="data"
      />,
    );
    expect(entries(data)).toEqual([["when", "2026-03-14"]]);
    const range = inForm(
      <DatePicker
        name="when"
        label="Dates"
        locale="en-US"
        selectionMode="range"
        defaultValue={["2026-03-14", "2026-03-20"]}
        formValue="data"
      />,
    );
    expect(entries(range)).toEqual([
      ["when", "2026-03-14"],
      ["when", "2026-03-20"],
    ]);
  });

  it("Combobox sends the option's value, not its label", () => {
    const text = inForm(<Combobox name="fruit" label="Fruit" options={FRUIT} defaultValue="b" />);
    expect(entries(text)).toEqual([["fruit", "Banana"]]);
    const data = inForm(
      <Combobox name="fruit" label="Fruit" options={FRUIT} defaultValue="b" formValue="data" />,
    );
    expect(entries(data)).toEqual([["fruit", "b"]]);
    const none = inForm(<Combobox name="fruit" label="Fruit" options={FRUIT} formValue="data" />);
    expect(entries(none)).toEqual([["fruit", ""]]);
  });

  it("TagsInput sends one entry per tag", () => {
    const text = inForm(<TagsInput name="topics" label="Topics" defaultValue={["react", "vue"]} />);
    expect(entries(text)).toEqual([["topics", "react, vue"]]);
    const data = inForm(
      <TagsInput name="topics" label="Topics" defaultValue={["react", "vue"]} formValue="data" />,
    );
    expect(entries(data)).toEqual([
      ["topics", "react"],
      ["topics", "vue"],
    ]);
  });
});

describe("required, empty", () => {
  it("an unrated RatingGroup sends an empty value, which required blocks", () => {
    const form = inForm(<RatingGroup name="rating" label="Rating" required />);
    expect(entries(form)).toEqual([["rating", ""]]);
    expect(form.checkValidity()).toBe(false);
  });

  it("a rated RatingGroup sends its rating", () => {
    const form = inForm(<RatingGroup name="rating" label="Rating" required defaultValue={4} />);
    expect(entries(form)).toEqual([["rating", "4"]]);
    expect(form.checkValidity()).toBe(true);
  });

  it("an empty SignaturePad blocks the submit", () => {
    const form = inForm(<SignaturePad name="signature" label="Signature" required />);
    expect(form.checkValidity()).toBe(false);
    const signed = inForm(
      <SignaturePad name="signature" label="Signature" required defaultPaths={["M 0 0 L 1 1"]} />,
    );
    expect(signed.checkValidity()).toBe(true);
  });

  /** The part focus moves on to, for each component whose hidden input the browser must reach. */
  const reportable: Array<[string, ReactNode, string]> = [
    ["TagsInput", <TagsInput key="t" name="f" label="Topics" required />, '[data-part="input"]'],
    [
      "RatingGroup",
      <RatingGroup key="r" name="f" label="Rating" required />,
      '[data-part="item"][tabindex="0"]',
    ],
    [
      "SignaturePad",
      <SignaturePad key="s" name="f" label="Signature" required />,
      '[data-part="control"]',
    ],
  ];

  it.each(reportable)("%s's invalid input can be reported, and passes focus on", (_, ui, part) => {
    const form = inForm(ui);
    const input = form.querySelector<HTMLInputElement>('input[name="f"]')!;
    expect(input.validity.valid).toBe(false);
    expect(input.hidden).toBe(false);
    expect(input.getAttribute("aria-hidden")).toBe("true");
    expect(input.tabIndex).toBe(-1);
    act(() => input.focus());
    expect(document.activeElement).toBe(form.querySelector(part));
  });

  it("Editable's input can be reported, and focusing it starts an edit", async () => {
    const form = inForm(<Editable name="title" label="Name" required />);
    const input = form.querySelector<HTMLInputElement>('input[name="title"]')!;
    expect(input.validity.valid).toBe(false);
    expect(input.hidden).toBe(false);
    expect(input.getAttribute("aria-hidden")).toBe("true");
    act(() => input.focus());
    // zag enters the edit on its next tick.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(form.querySelector('[data-part="preview"]')!.hasAttribute("hidden")).toBe(true);
    expect(input.hasAttribute("aria-hidden")).toBe(false);
  });
});
