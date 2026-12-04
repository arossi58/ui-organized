import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import Fixture from "./Collapsible.fixture.svelte";

/**
 * A trigger projected through `asChild`, which the parity gate does not render:
 * its scenarios pass props, never snippets. React pins the same cases in
 * `Collapsible.test.tsx`, and Vue in its own `Collapsible.test.ts`.
 *
 * A projected element keeps its own look. The trigger used to stamp its own
 * classes on it: `.collapsible__trigger` strips a background and padding, and
 * `text-emphasis-body-large` outranks a Button's text class.
 */
const trigger = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(`[data-testid="${id}"] [data-part="trigger"]`)!;

describe("CollapsibleTrigger asChild", () => {
  it("leaves the projected element its own look", () => {
    const { container } = render(Fixture);
    const classes = [...trigger(container, "projected").classList];
    expect(classes).toEqual(expect.arrayContaining(["btn", "btn--secondary", "btn--sm", "mine"]));
    expect(classes).not.toContain("collapsible__trigger");
    expect(classes).not.toContain("text-emphasis-body-large");
    expect(trigger(container, "projected").textContent?.trim()).toBe("Show more");
  });

  it("keeps its own classes when it renders its own button", () => {
    const { container } = render(Fixture);
    expect([...trigger(container, "own").classList]).toEqual([
      "collapsible__trigger",
      "text-emphasis-body-large",
    ]);
  });
});
