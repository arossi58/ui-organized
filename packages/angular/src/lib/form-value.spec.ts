import { provideZonelessChangeDetection, signal, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioCombobox } from "./combobox/combobox.js";
import { UioDatePicker } from "./date-picker/date-picker.js";
import { UioEditable } from "./editable/editable.js";
import { UioNumberField } from "./number-field/number-field.js";
import { UioRatingGroup } from "./rating-group/rating-group.js";
import { UioSignaturePad } from "./signature-pad/signature-pad.js";
import { UioTagsInput } from "./tags-input/tags-input.js";

/**
 * What a form receives from the inputs that keep their value in a hidden input.
 * The same cases as React's `formValue.test.tsx`, which says what each guards;
 * the browser half, a real submit blocked with focus moved, is the parity
 * harness's forms spec.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */

const FRUIT = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];
const PRICE = { style: "currency", currency: "USD" } as const;

describe("what a form receives", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    // No icon set is registered here, and Icon says so; nothing below is about icons.
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  const inForm = (component: Type<unknown>, props: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(component);
    const instance = fixture.componentInstance as Record<string, unknown>;
    for (const [key, value] of Object.entries(props)) instance[key] = signal(value);
    const form = document.body.appendChild(document.createElement("form"));
    form.appendChild(fixture.nativeElement as HTMLElement);
    fixture.detectChanges();
    return { form, fixture };
  };

  const entries = (form: HTMLFormElement) => [...new FormData(form)];

  describe('formValue="data"', () => {
    it("NumberField sends the number, not the formatted text", () => {
      const base = { name: "price", label: "Price", format: PRICE, value: 1299.5 };
      expect(entries(inForm(UioNumberField, base).form)).toEqual([["price", "$1,299.50"]]);
      expect(entries(inForm(UioNumberField, { ...base, formValue: "data" }).form)).toEqual([
        ["price", "1299.5"],
      ]);
      const empty = inForm(UioNumberField, { name: "price", label: "Price", formValue: "data" });
      expect(entries(empty.form)).toEqual([["price", ""]]);
    });

    it("DatePicker sends ISO dates, one entry each", () => {
      const base = { name: "when", label: "Date", locale: "en-US", value: ["2026-03-14"] };
      expect(entries(inForm(UioDatePicker, base).form)).toEqual([["when", "03/14/2026"]]);
      expect(entries(inForm(UioDatePicker, { ...base, formValue: "data" }).form)).toEqual([
        ["when", "2026-03-14"],
      ]);
      const range = inForm(UioDatePicker, {
        ...base,
        selectionMode: "range",
        value: ["2026-03-14", "2026-03-20"],
        formValue: "data",
      });
      expect(entries(range.form)).toEqual([
        ["when", "2026-03-14"],
        ["when", "2026-03-20"],
      ]);
    });

    it("Combobox sends the option's value, not its label", () => {
      const base = { name: "fruit", label: "Fruit", options: FRUIT, value: "b" };
      expect(entries(inForm(UioCombobox, base).form)).toEqual([["fruit", "Banana"]]);
      expect(entries(inForm(UioCombobox, { ...base, formValue: "data" }).form)).toEqual([
        ["fruit", "b"],
      ]);
      const none = inForm(UioCombobox, {
        name: "fruit",
        label: "Fruit",
        options: FRUIT,
        formValue: "data",
      });
      expect(entries(none.form)).toEqual([["fruit", ""]]);
    });

    it("TagsInput sends one entry per tag", () => {
      const base = { name: "topics", label: "Topics", value: ["react", "vue"] };
      expect(entries(inForm(UioTagsInput, base).form)).toEqual([["topics", "react, vue"]]);
      expect(entries(inForm(UioTagsInput, { ...base, formValue: "data" }).form)).toEqual([
        ["topics", "react"],
        ["topics", "vue"],
      ]);
    });
  });

  describe("required, empty", () => {
    it("an unrated RatingGroup sends an empty value, which required blocks", () => {
      const { form } = inForm(UioRatingGroup, { name: "rating", label: "Rating", required: true });
      expect(entries(form)).toEqual([["rating", ""]]);
      expect(form.checkValidity()).toBe(false);
    });

    it("a rated RatingGroup sends its rating", () => {
      const { form } = inForm(UioRatingGroup, {
        name: "rating",
        label: "Rating",
        required: true,
        value: 4,
      });
      expect(entries(form)).toEqual([["rating", "4"]]);
      expect(form.checkValidity()).toBe(true);
    });

    it("an empty SignaturePad blocks the submit", () => {
      const base = { name: "signature", label: "Signature", required: true };
      expect(inForm(UioSignaturePad, base).form.checkValidity()).toBe(false);
      const signed = inForm(UioSignaturePad, { ...base, paths: ["M 0 0 L 1 1"] });
      expect(signed.form.checkValidity()).toBe(true);
    });

    const reportable: Array<[string, Type<unknown>, string, string]> = [
      ["TagsInput", UioTagsInput, "Topics", '[data-part="input"]'],
      ["RatingGroup", UioRatingGroup, "Rating", '[data-part="item"][tabindex="0"]'],
      ["SignaturePad", UioSignaturePad, "Signature", '[data-part="control"]'],
    ];

    it.each(reportable)(
      "%s's invalid input can be reported, and passes focus on",
      (_, component, label, part) => {
        const { form } = inForm(component, { name: "f", label, required: true });
        const input = form.querySelector<HTMLInputElement>('input[name="f"]')!;
        expect(input.validity.valid).toBe(false);
        expect(input.hidden).toBe(false);
        expect(input.getAttribute("aria-hidden")).toBe("true");
        expect(input.tabIndex).toBe(-1);
        input.focus();
        expect(document.activeElement).toBe(form.querySelector(part));
      },
    );

    it("Editable's input can be reported, and focusing it starts an edit", () => {
      const { form, fixture } = inForm(UioEditable, {
        name: "title",
        label: "Name",
        required: true,
      });
      const input = form.querySelector<HTMLInputElement>('input[name="title"]')!;
      expect(input.validity.valid).toBe(false);
      expect(input.hidden).toBe(false);
      expect(input.getAttribute("aria-hidden")).toBe("true");
      input.focus();
      fixture.detectChanges();
      expect(form.querySelector('[data-part="preview"]')!.hasAttribute("hidden")).toBe(true);
      expect(input.hasAttribute("aria-hidden")).toBe(false);
    });
  });
});
