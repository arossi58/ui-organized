// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach } from "vitest";
import { createApp, h, type App } from "vue";
import Collapsible from "./Collapsible.vue";
import CollapsibleContent from "./CollapsibleContent.vue";
import CollapsibleTrigger from "./CollapsibleTrigger.vue";
import Button from "../Button/Button.vue";

/**
 * A trigger projected through `as-child`, which the parity gate does not render:
 * its scenarios pass props, never slots. React and Svelte pin the same cases in
 * their own `Collapsible.test`.
 *
 * A projected element keeps its own look. The trigger used to stamp its own
 * classes on it: `.collapsible__trigger` strips a background and padding, and
 * `text-emphasis-body-large` outranks a Button's text class.
 */
const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

function mount(asChild: boolean) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(Collapsible, null, () => [
        asChild
          ? h(CollapsibleTrigger, { asChild: true, class: "mine" }, () =>
              h(Button, { intent: "secondary", size: "sm" }, () => "Show more"),
            )
          : h(CollapsibleTrigger, null, () => "Show more"),
        h(CollapsibleContent, null, () => "Details"),
      ]),
  });
  app.mount(host);
  mounted.push({ app, host });
  return host.querySelector<HTMLElement>('[data-part="trigger"]')!;
}

describe("CollapsibleTrigger as-child", () => {
  it("leaves the projected element its own look", () => {
    const trigger = mount(true);
    const classes = [...trigger.classList];
    expect(classes).toEqual(expect.arrayContaining(["btn", "btn--secondary", "btn--sm", "mine"]));
    expect(classes).not.toContain("collapsible__trigger");
    expect(classes).not.toContain("text-emphasis-body-large");
    expect(trigger.textContent?.trim()).toBe("Show more");
  });

  it("keeps its own classes when it renders its own button", () => {
    expect([...mount(false).classList]).toEqual(["collapsible__trigger", "text-emphasis-body-large"]);
  });
});
