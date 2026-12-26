// @vitest-environment jsdom
/**
 * WCAG 2.5.3, label in name. zag labels the clear trigger "clear signature",
 * which replaces the name its text gives it; that held only while the text was
 * the default "Clear". The other three libraries pin the same cases.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { SignaturePad } from "./SignaturePad.js";
import { registerIconSet } from "../../icons/registry.js";

let container: HTMLDivElement;
let root: Root;
const PATHS = ["M 10 40 q 20 -30 40 0"];

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // The clear trigger carries an icon; a stub set keeps the missing-set warning out.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function clearTrigger(node: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(node));
  return container.querySelector<HTMLButtonElement>('[data-part="clear-trigger"]')!;
}

describe("SignaturePad clear trigger", () => {
  it("is named by its label", () => {
    const trigger = clearTrigger(<SignaturePad defaultPaths={PATHS} clearLabel="Start over" />);
    expect(trigger.textContent?.trim()).toBe("Start over");
    expect(trigger.hasAttribute("aria-label")).toBe(false);
  });

  it("keeps zag's name when it has no label, the icon alone", () => {
    const trigger = clearTrigger(<SignaturePad defaultPaths={PATHS} clearLabel="" />);
    expect(trigger.getAttribute("aria-label")).toBe("clear signature");
  });
});
