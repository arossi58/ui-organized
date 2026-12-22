// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { createApp, h, nextTick, ref, type App, type Ref } from "vue";
import ColorPicker from "./ColorPicker.vue";
import type { ColorPickerProps } from "./ColorPicker.types.js";

/**
 * `format`, the notation the picker emits. `hex` and `oklch` were React's alone
 * (#218); the machine cannot hold either, so both run on rgba underneath, and a
 * `v-model` hands the emitted string straight back in.
 */
beforeAll(() => {
  // zag's popper measures with both; jsdom ships neither.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function scrollTo() {};
  globalThis.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof matchMedia;
});

const mounted: App[] = [];
afterEach(() => {
  for (const app of mounted.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
};

/** A listener, as `h` takes one: an `on`-prefixed prop. */
type Listeners = { onValueChangeEnd?: (value: string) => void };

/** `defaultOpen` so the picker's fields are in the document to be read. */
async function mount(props: Partial<ColorPickerProps> & Listeners, model?: Ref<string>) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(ColorPicker, {
        label: "Brand",
        defaultValue: "#2563eb",
        defaultOpen: true,
        ...props,
        ...(model && {
          modelValue: model.value,
          "onUpdate:modelValue": (next: string) => (model.value = next),
        }),
      }),
  });
  app.mount(host);
  mounted.push(app);
  await settle();
}

const trigger = () => document.querySelector(".color-picker__value-text")?.textContent?.trim();
const submitted = (name: string) =>
  [...document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)].map((el) => el.value);
/** The color the machine holds, in its own notation: Ark's input, named by the label. */
const held = () => document.querySelector<HTMLInputElement>('input[aria-label="Brand"]')?.value;
const notation = () =>
  document.querySelector(".color-picker__format .select-field__value")?.textContent?.trim();

/** Types into a field and presses Enter, which commits the edit. */
async function type(label: string, text: string) {
  const input = document.querySelector<HTMLInputElement>(
    `.color-picker__field input[aria-label="${label}"]`,
  )!;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await settle();
}

describe("format", () => {
  it.each([
    ["rgba", "rgba(37, 99, 235, 1)"],
    ["hsla", "hsla(221.21, 83.19%, 53.33%, 1)"],
    ["hex", "#2563EB"],
    ["oklch", "oklch(0.54615 0.21521 262.881)"],
  ] as const)("shows the value on the trigger as %s", async (format, expected) => {
    await mount({ format });
    expect(trigger()).toBe(expected);
  });

  it.each([
    ["rgba", "rgba(37, 99, 235, 1)"],
    ["hex", "#2563EB"],
    ["oklch", "oklch(0.54615 0.21521 262.881)"],
  ] as const)("submits %s under the field's name, and only once", async (format, expected) => {
    await mount({ format, name: "brand" });
    expect(submitted("brand")).toEqual([expected]);
  });

  it.each([
    ["hex", "HEX"],
    ["oklch", "OKLCH"],
  ] as const)("opens the fields on %s", async (format, expected) => {
    await mount({ format });
    expect(notation()).toBe(expected);
  });

  it("emits its own notation from an edit", async () => {
    const changes: string[] = [];
    await mount({ format: "oklch", onValueChangeEnd: (value: string) => changes.push(value) });
    await type("OKLCH", "0.62796 0.25768 29.234");
    expect(changes).toEqual(["oklch(0.62796 0.25768 29.234)"]);
    expect(trigger()).toBe("oklch(0.62796 0.25768 29.234)");
  });
});

describe("v-model", () => {
  it("takes an OKLCH value, its own output included", async () => {
    const model = ref("oklch(0.54615 0.21521 262.881)");
    await mount({ format: "oklch" }, model);
    expect(trigger()).toBe("oklch(0.54615 0.21521 262.881)");

    await type("OKLCH", "0.62796 0.25768 29.234");
    expect(model.value).toBe("oklch(0.62796 0.25768 29.234)");
    expect(trigger()).toBe("oklch(0.62796 0.25768 29.234)");
  });

  /* The hex a change hands back has no alpha in it, so re-parsing that string
     would make the picker opaque again on every change. Read off the machine's
     own input, not the field: a field keeps showing what was typed into it when
     the color it shows has not moved. */
  it("keeps alpha through a hex value, which has none", async () => {
    const model = ref("#2563EB");
    await mount({ format: "hex" }, model);

    await type("A", "0.5");
    expect(model.value).toBe("#2563EB");
    expect(held()).toBe("rgba(37, 99, 235, 0.5)");

    await type("HEX", "#ff0000");
    expect(model.value).toBe("#FF0000");
    expect(held()).toBe("rgba(255, 0, 0, 0.5)");
  });
});
