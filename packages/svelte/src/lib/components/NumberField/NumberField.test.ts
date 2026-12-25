import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import NumberField from "./NumberField.svelte";

/**
 * #306: with a currency format, zag hands the formatted value over as
 * `defaultValue`, zag-svelte renames it `value`, and Svelte writes it whenever
 * it changes, so "2" became "$2.00" while it was being typed.
 */
const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve));
};

describe("NumberField typing", () => {
  it("keeps what is typed into a currency field while it is typed", async () => {
    const view = render(NumberField, {
      props: {
        label: "Budget",
        defaultValue: 1299.5,
        format: { style: "currency", currency: "USD" },
      },
    });
    await settle();
    const input = view.container.querySelector<HTMLInputElement>('[data-part="input"]')!;
    expect(input.value).toBe("$1,299.50");

    input.focus();
    for (const text of ["2", "20"]) {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      expect(input.value).toBe(text);
    }
  });
});
