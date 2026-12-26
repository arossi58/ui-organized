/**
 * What a form receives from the inputs that keep their value in a hidden input.
 * The same cases as React's `formValue.test.tsx`, which says what each guards;
 * the browser half, a real submit blocked with focus moved, is the parity
 * harness's forms spec.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { tick, type Component } from "svelte";
import Combobox from "./components/Combobox/Combobox.svelte";
import DatePicker from "./components/DatePicker/DatePicker.svelte";
import Editable from "./components/Editable/Editable.svelte";
import NumberField from "./components/NumberField/NumberField.svelte";
import RatingGroup from "./components/RatingGroup/RatingGroup.svelte";
import SignaturePad from "./components/SignaturePad/SignaturePad.svelte";
import TagsInput from "./components/TagsInput/TagsInput.svelte";

const FRUIT = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];
const PRICE = { style: "currency", currency: "USD" } as const;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 20));
};

// Any component of this library: each takes its own props, and these cases
// pass the ones it declares.
type AnyComponent = Component<any>;

async function inForm(component: AnyComponent, props: Record<string, unknown>) {
  // No icon set is registered here, and Icon says so; nothing below is about icons.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const form = document.body.appendChild(document.createElement("form"));
  render(component, { props, target: form });
  await settle();
  return form;
}

const entries = (form: HTMLFormElement) => [...new FormData(form)];

describe('formValue="data"', () => {
  it("NumberField sends the number, not the formatted text", async () => {
    const base = { name: "price", label: "Price", format: PRICE, defaultValue: 1299.5 };
    expect(entries(await inForm(NumberField, base))).toEqual([["price", "$1,299.50"]]);
    expect(entries(await inForm(NumberField, { ...base, formValue: "data" }))).toEqual([
      ["price", "1299.5"],
    ]);
    const empty = await inForm(NumberField, { name: "price", label: "Price", formValue: "data" });
    expect(entries(empty)).toEqual([["price", ""]]);
  });

  it("DatePicker sends ISO dates, one entry each", async () => {
    const base = { name: "when", label: "Date", locale: "en-US", defaultValue: ["2026-03-14"] };
    expect(entries(await inForm(DatePicker, base))).toEqual([["when", "03/14/2026"]]);
    expect(entries(await inForm(DatePicker, { ...base, formValue: "data" }))).toEqual([
      ["when", "2026-03-14"],
    ]);
    const range = await inForm(DatePicker, {
      ...base,
      selectionMode: "range",
      defaultValue: ["2026-03-14", "2026-03-20"],
      formValue: "data",
    });
    expect(entries(range)).toEqual([
      ["when", "2026-03-14"],
      ["when", "2026-03-20"],
    ]);
  });

  it("Combobox sends the option's value, not its label", async () => {
    const base = { name: "fruit", label: "Fruit", options: FRUIT, defaultValue: "b" };
    expect(entries(await inForm(Combobox, base))).toEqual([["fruit", "Banana"]]);
    expect(entries(await inForm(Combobox, { ...base, formValue: "data" }))).toEqual([
      ["fruit", "b"],
    ]);
    const none = await inForm(Combobox, {
      name: "fruit",
      label: "Fruit",
      options: FRUIT,
      formValue: "data",
    });
    expect(entries(none)).toEqual([["fruit", ""]]);
  });

  it("TagsInput sends one entry per tag", async () => {
    const base = { name: "topics", label: "Topics", defaultValue: ["react", "vue"] };
    expect(entries(await inForm(TagsInput, base))).toEqual([["topics", "react, vue"]]);
    expect(entries(await inForm(TagsInput, { ...base, formValue: "data" }))).toEqual([
      ["topics", "react"],
      ["topics", "vue"],
    ]);
  });
});

describe("required, empty", () => {
  it("an unrated RatingGroup sends an empty value, which required blocks", async () => {
    const form = await inForm(RatingGroup, { name: "rating", label: "Rating", required: true });
    expect(entries(form)).toEqual([["rating", ""]]);
    expect(form.checkValidity()).toBe(false);
  });

  it("a rated RatingGroup sends its rating", async () => {
    const form = await inForm(RatingGroup, {
      name: "rating",
      label: "Rating",
      required: true,
      defaultValue: 4,
    });
    expect(entries(form)).toEqual([["rating", "4"]]);
    expect(form.checkValidity()).toBe(true);
  });

  it("an empty SignaturePad blocks the submit", async () => {
    const base = { name: "signature", label: "Signature", required: true };
    expect((await inForm(SignaturePad, base)).checkValidity()).toBe(false);
    const signed = await inForm(SignaturePad, { ...base, defaultPaths: ["M 0 0 L 1 1"] });
    expect(signed.checkValidity()).toBe(true);
  });

  const reportable: Array<[string, AnyComponent, string, string]> = [
    ["TagsInput", TagsInput, "Topics", '[data-part="input"]'],
    ["RatingGroup", RatingGroup, "Rating", '[data-part="item"][tabindex="0"]'],
    ["SignaturePad", SignaturePad, "Signature", '[data-part="control"]'],
  ];

  it.each(reportable)(
    "%s's invalid input can be reported, and passes focus on",
    async (_, component, label, part) => {
      const form = await inForm(component, { name: "f", label, required: true });
      const input = form.querySelector<HTMLInputElement>('input[name="f"]')!;
      expect(input.validity.valid).toBe(false);
      expect(input.hidden).toBe(false);
      expect(input.getAttribute("aria-hidden")).toBe("true");
      expect(input.tabIndex).toBe(-1);
      input.focus();
      expect(document.activeElement).toBe(form.querySelector(part));
    },
  );

  it("Editable's input can be reported, and focusing it starts an edit", async () => {
    const form = await inForm(Editable, { name: "title", label: "Name", required: true });
    const input = form.querySelector<HTMLInputElement>('input[name="title"]')!;
    expect(input.validity.valid).toBe(false);
    expect(input.hidden).toBe(false);
    expect(input.getAttribute("aria-hidden")).toBe("true");
    input.focus();
    await settle();
    expect(form.querySelector('[data-part="preview"]')!.hasAttribute("hidden")).toBe(true);
    expect(input.hasAttribute("aria-hidden")).toBe(false);
  });
});
