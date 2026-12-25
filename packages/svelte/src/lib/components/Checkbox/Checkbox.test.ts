import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import Checkbox from "./Checkbox.svelte";

/**
 * #308: a click on an indeterminate box. The page still says indeterminate, so
 * the box must too, and send nothing, as React's does. Ark's root wrote the
 * click back into its own `checked`, which `indeterminate` never changed again.
 */
describe("Checkbox indeterminate", () => {
  it("stays indeterminate, and sends nothing, after a click", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const view = render(Checkbox, {
      target: form,
      props: { label: "Accept", name: "accept", indeterminate: true },
    });
    await tick();
    const root = view.container.querySelector<HTMLElement>('[data-part="root"]')!;
    expect(root.getAttribute("data-state")).toBe("indeterminate");

    root.click();
    await tick();
    await new Promise((resolve) => setTimeout(resolve));
    expect(root.getAttribute("data-state")).toBe("indeterminate");
    expect([...new FormData(form)]).toEqual([]);
    form.remove();
  });
});
