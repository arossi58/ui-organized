import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import Editable from "./Editable.svelte";

/**
 * WCAG 2.5.3, label in name: Save is named by its text. zag labels it "submit",
 * which replaced the name, so a voice-control user saying "Save" reached
 * nothing. Edit and Cancel keep zag's labels, which contain their text. React,
 * Vue and Angular pin the same case in their own Editable tests.
 */
afterEach(cleanup);

describe("Editable controls", () => {
  it("names the Save button by its text", () => {
    const { container } = render(Editable, {
      props: { showControls: true, defaultValue: "Vinny" },
    });
    const save = container.querySelector<HTMLButtonElement>('[data-part="submit-trigger"]')!;
    expect(save.textContent?.trim()).toBe("Save");
    expect(save.hasAttribute("aria-label")).toBe(false);
  });
});
