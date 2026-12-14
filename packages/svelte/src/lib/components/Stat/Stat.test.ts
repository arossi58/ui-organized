import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import Stat from "./Stat.svelte";

/**
 * The delta's screen-reader prefix ends in a space, as React's does. Svelte
 * trims whitespace at the end of an element's content, so a literal `, ` before
 * `</span>` lost it and a screen reader heard "Increase,+18%" run together.
 */
describe("Stat delta", () => {
  it("separates the trend's label from the delta with a comma and a space", () => {
    const { container } = render(Stat, {
      props: { label: "Revenue", value: "$48k", delta: "+18%", trend: "up" },
    });
    expect(container.querySelector(".stat__sr")?.textContent).toBe("Increase, ");
    expect(container.querySelector(".stat__delta")?.textContent).toContain("Increase, +18%");
  });

  it("uses the caller's trend label with the same separator", () => {
    const { container } = render(Stat, {
      props: { label: "Churn", value: "2%", delta: "-1%", trend: "down", trendLabel: "Fell" },
    });
    expect(container.querySelector(".stat__sr")?.textContent).toBe("Fell, ");
  });
});
