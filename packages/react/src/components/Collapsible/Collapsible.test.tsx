// @vitest-environment jsdom
/**
 * A trigger and a panel projected through `render`, which the parity gate does
 * not render: its scenarios pass props, never elements.
 *
 * The trigger used to drop its `children` when given `render`, so a projected
 * Button had no label, and it stamped its own classes on the element:
 * `.collapsible__trigger` strips a background and padding, and
 * `text-emphasis-body-large` outranks a Button's text class. The panel dropped
 * its children the same way.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./Collapsible.js";
import { Button } from "../Button/index.js";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const mounted: Array<{ root: Root; host: HTMLElement }> = [];
function mount(ui: ReactNode) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(ui));
  mounted.push({ root, host });
  return host;
}
afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    act(() => root.unmount());
    host.remove();
  }
});

const trigger = (host: HTMLElement) =>
  host.querySelector<HTMLElement>('[data-scope="collapsible"][data-part="trigger"]')!;
const panel = (host: HTMLElement) =>
  host.querySelector<HTMLElement>('[data-scope="collapsible"][data-part="content"]')!;

describe("CollapsibleTrigger render", () => {
  it("projects its children into the rendered element", () => {
    const host = mount(
      <Collapsible>
        <CollapsibleTrigger render={<Button intent="secondary" size="sm" />}>Show more</CollapsibleTrigger>
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>,
    );
    expect(trigger(host).textContent).toBe("Show more");
  });

  it("leaves the rendered element its own look", () => {
    const host = mount(
      <Collapsible>
        <CollapsibleTrigger className="mine" render={<Button intent="secondary" size="sm" />}>
          Show more
        </CollapsibleTrigger>
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>,
    );
    const classes = [...trigger(host).classList];
    expect(classes).toEqual(expect.arrayContaining(["btn", "btn--secondary", "btn--sm", "mine"]));
    expect(classes).not.toContain("collapsible__trigger");
    expect(classes).not.toContain("text-emphasis-body-large");
  });

  it("still toggles the panel", async () => {
    const host = mount(
      <Collapsible>
        <CollapsibleTrigger render={<Button intent="secondary" />}>Show more</CollapsibleTrigger>
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>,
    );
    expect(trigger(host).getAttribute("aria-expanded")).toBe("false");
    await act(async () => trigger(host).click());
    expect(trigger(host).getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps its own classes when it renders its own button", () => {
    const host = mount(
      <Collapsible>
        <CollapsibleTrigger>Show more</CollapsibleTrigger>
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>,
    );
    expect([...trigger(host).classList]).toEqual(["collapsible__trigger", "text-emphasis-body-large"]);
  });
});

describe("CollapsibleContent render", () => {
  it("projects its children and keeps the panel class its animation needs", () => {
    const host = mount(
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Show more</CollapsibleTrigger>
        <CollapsibleContent render={<section />}>Details</CollapsibleContent>
      </Collapsible>,
    );
    expect(panel(host).tagName).toBe("SECTION");
    expect(panel(host).textContent).toBe("Details");
    expect(panel(host).classList).toContain("collapsible__panel");
  });
});
