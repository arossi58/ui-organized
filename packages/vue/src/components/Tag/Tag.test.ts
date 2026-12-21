// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, vi } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import Tag from "./Tag.vue";
import Chip from "../Chip/Chip.vue";

/**
 * What makes a Tag or a Chip removable. React's is `onRemove`, and a `@remove`
 * listener compiles to that same prop, so a listener alone shows the button,
 * as it does in React. `removable` still shows one with nothing listening
 * (#210).
 */
const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.restoreAllMocks();
});

async function mount(component: typeof Tag | typeof Chip, props: Record<string, unknown>) {
  // No icon set is registered here, so the close glyph warns.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render: () => h(component, props, () => "Design") });
  app.mount(host);
  mounted.push({ app, host });
  await nextTick();
  return host;
}

describe.each([
  ["Tag", Tag, ".tag__remove"],
  ["Chip", Chip, ".chip__remove"],
] as const)("%s remove", (_, component, selector) => {
  it("shows the button for a listener alone, and calls it with the click", async () => {
    const onRemove = vi.fn();
    const host = await mount(component, { onRemove, removeLabel: "Remove Design" });
    const button = host.querySelector<HTMLButtonElement>(selector)!;
    expect(button).not.toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Remove Design");
    button.click();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove.mock.calls[0]![0]).toBeInstanceOf(MouseEvent);
  });

  it("still shows it for `removable` with nothing listening", async () => {
    const host = await mount(component, { removable: true, removeLabel: "Remove Design" });
    expect(host.querySelector(selector)).not.toBeNull();
  });

  it("shows none with neither", async () => {
    const host = await mount(component, { removeLabel: "Remove Design" });
    expect(host.querySelector(selector)).toBeNull();
  });
});
