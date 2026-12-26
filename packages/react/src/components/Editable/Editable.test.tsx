// @vitest-environment jsdom
/**
 * WCAG 2.5.3, label in name: Save is named by its text. zag labels it "submit",
 * which replaced the name, so a voice-control user saying "Save" reached
 * nothing. Edit and Cancel keep zag's labels, which contain their text. Svelte,
 * Vue and Angular pin the same case in their own Editable tests.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Editable } from "./Editable.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("Editable controls", () => {
  it("names the Save button by its text", () => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => root.render(<Editable showControls defaultValue="Vinny" />));
    const save = container.querySelector<HTMLButtonElement>('[data-part="submit-trigger"]')!;
    expect(save.textContent?.trim()).toBe("Save");
    expect(save.hasAttribute("aria-label")).toBe(false);
  });
});
