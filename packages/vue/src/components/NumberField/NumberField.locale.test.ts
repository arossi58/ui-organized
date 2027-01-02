// @vitest-environment jsdom
//
// A file of its own because NumberField.test.ts runs on the server environment.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { LocaleProvider } from "@ark-ui/vue";
import NumberField from "./NumberField.vue";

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

const mounted: { app: App; form: HTMLFormElement }[] = [];
afterEach(() => {
  for (const { app, form } of mounted.splice(0)) {
    app.unmount();
    form.remove();
  }
  vi.restoreAllMocks();
});

/** zag writes the box in an animation frame. */
const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
};

async function inForm(render: () => VNode): Promise<HTMLFormElement> {
  // No icon set is registered in a unit test, so the steppers say so.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const form = document.body.appendChild(document.createElement("form"));
  const app = createApp({ render });
  app.mount(form);
  mounted.push({ app, form });
  await settle();
  return form;
}

const input = (form: HTMLFormElement) =>
  form.querySelector<HTMLInputElement>('[data-part="input"]')!;
const sent = (form: HTMLFormElement) => new FormData(form).get("n");
/** French groups with a narrow no-break space and spaces the symbol with a no-break one. */
const flat = (text: string) => text.replace(/\s/gu, " ");

async function type(form: HTMLFormElement, text: string) {
  const box = input(form);
  box.value = text;
  box.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

describe("NumberField writes the number it is given (#390)", () => {
  it("writes a percent as a percent, with no provider", async () => {
    const uncontrolled = await inForm(() =>
      h(NumberField, {
        name: "n",
        label: "Rate",
        format: PERCENT,
        defaultValue: 0.25,
        formValue: "data",
      }),
    );
    expect(input(uncontrolled).value).toBe("25%");
    expect(sent(uncontrolled)).toBe("0.25");
    expect(input(uncontrolled).getAttribute("aria-valuenow")).toBe("0.25");

    const controlled = await inForm(() =>
      h(NumberField, {
        name: "n",
        label: "Rate",
        format: PERCENT,
        modelValue: 0.25,
        formValue: "data",
      }),
    );
    expect(input(controlled).value).toBe("25%");
    expect(sent(controlled)).toBe("0.25");
  });

  it.each([
    ["de-DE", "1.299,50 €"],
    ["fr-FR", "1 299,50 €"],
  ])("writes euros in %s under a LocaleProvider", async (locale, shown) => {
    for (const given of [{ defaultValue: 1299.5 }, { modelValue: 1299.5 }]) {
      const form = await inForm(() =>
        h(LocaleProvider, { locale }, () =>
          h(NumberField, { name: "n", label: "Price", format: EUR, formValue: "data", ...given }),
        ),
      );
      expect(flat(input(form).value)).toBe(shown);
      expect(sent(form)).toBe("1299.5");
    }
  });

  it("still writes a plain number as it is, in any locale", async () => {
    const form = await inForm(() =>
      h(LocaleProvider, { locale: "de-DE" }, () =>
        h(NumberField, { name: "n", label: "Count", defaultValue: 1299.5, formValue: "data" }),
      ),
    );
    expect(input(form).value).toBe("1299.5");
    expect(sent(form)).toBe("1299.5");
  });
});

describe("NumberField under a parent that feeds each number back", () => {
  const Fed = defineComponent({
    props: { format: { type: Object, required: true } },
    setup(props) {
      const value = ref<number | null>(null);
      return () => [
        h(NumberField, {
          name: "n",
          label: "Price",
          format: props.format as Intl.NumberFormatOptions,
          modelValue: value.value,
          "onUpdate:modelValue": (next: number | null) => (value.value = next),
          formValue: "data",
        }),
        h(
          "button",
          { type: "button", "data-testid": "five", onClick: () => (value.value = 5) },
          "Five",
        ),
      ];
    },
  });

  it.each([
    ["en-US", ["1", "1.", "1.2"], "$1.20", USD, "$5.00"],
    ["de-DE", ["1", "1,", "1,2"], "1,20 €", EUR, "5,00 €"],
  ] as const)("leaves the typed text alone in %s", async (locale, steps, blurred, format, five) => {
    const form = await inForm(() => h(LocaleProvider, { locale }, () => h(Fed, { format })));
    const box = input(form);
    box.focus();
    await settle();
    for (const text of steps) {
      await type(form, text);
      expect(box.value).toBe(text);
    }
    expect(sent(form)).toBe("1.2");

    box.blur();
    await settle();
    expect(flat(box.value)).toBe(blurred);
    expect(sent(form)).toBe("1.2");

    // A number the parent sets itself is written afresh.
    form.querySelector<HTMLButtonElement>("[data-testid=five]")!.click();
    await settle();
    expect(flat(box.value)).toBe(five);
    expect(sent(form)).toBe("5");
  });
});
