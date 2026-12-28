// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
/**
 * The caller's `class`, which the parity gate structurally cannot check.
 *
 * `Tour.Root` renders no element, so a class handed to `<Tour>` has nothing to
 * fall through onto — Vue drops it silently rather than warning. React and
 * Svelte both merge it onto the card with `clsx(tourStyles(…), className)`, and
 * this component did not, so a consumer's class reached nothing in Vue alone.
 *
 * The gate is blind to it for a reason worth stating: everything Tour renders is
 * teleported, so a parity case asserting "the card carries the class" compares
 * React's absent card against Vue's absent card and passes. Coverage that can
 * only pass is worse than none, which is why the case was deliberately not
 * written and this file exists instead.
 *
 * Mounted in the document, and read once a tick has passed: the card is
 * teleported to the body after the tour mounts, never on the server, so a
 * server render and its hydration agree (see ClientTeleport.vue). A server
 * render therefore has no card to read at all.
 */
import { describe, it, expect, afterEach } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import Tour from "./Tour.vue";

const STEPS = [{ id: "one", title: "First", description: "Something to see" }];

/** The card, wherever the teleport put it. */
const cardClasses = (html: string): string[] => {
  const match = /<div[^>]*data-scope="tour"[^>]*data-part="content"[^>]*>/.exec(html);
  if (!match) return [];
  const cls = /\sclass="([^"]*)"/.exec(match[0]);
  return cls?.[1]?.split(/\s+/).filter(Boolean) ?? [];
};

const apps: App[] = [];
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

const render = async (props: Record<string, unknown>): Promise<string> => {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render: () => h(Tour, { steps: STEPS, stepId: "one", ...props }) });
  apps.push(app);
  app.mount(host);
  await nextTick();
  return document.body.innerHTML;
};

describe("Tour", () => {
  it("puts the caller's class on the card alongside its own", async () => {
    const classes = cardClasses(await render({ class: "mine" }));
    expect(classes).toContain("mine");
    // Still its own, not replaced by the caller's.
    expect(classes.some((c) => c.startsWith("tour"))).toBe(true);
  });

  it("renders the card's own classes when no class is given", async () => {
    const classes = cardClasses(await render({}));
    expect(classes.length).toBeGreaterThan(0);
    expect(classes).not.toContain("mine");
  });

  it("keeps the variant and size recipes when a class is added", async () => {
    const plain = cardClasses(await render({ size: "lg" }));
    const withClass = cardClasses(await render({ size: "lg", class: "mine" }));
    // The caller's class is additive: everything the recipe produced survives.
    for (const c of plain) expect(withClass).toContain(c);
  });
});
