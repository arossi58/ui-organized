// @vitest-environment jsdom
/**
 * A ContextMenu open from the start, server-rendered and hydrated, as Next.js
 * does it (#374).
 *
 * Ark's Portal renders its children in place on the server and during
 * hydration, then moves them into a portal. The commit that swaps the two ran
 * the placement from #363 on the positioner it had just taken out of the
 * document, whose `getRootNode()` is itself: `getElementById` is not a
 * function, and React threw the whole server-rendered page away.
 */
import { act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "./ContextMenu.js";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const mounted: { root: Root; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    act(() => root.unmount());
    host.remove();
  }
  vi.restoreAllMocks();
});

function Page() {
  return (
    <main>
      <h1>Files</h1>
      <ContextMenu defaultOpen>
        <ContextMenuTrigger>Right-click a file</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem value="copy">Copy</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </main>
  );
}

/** Run animation frames until none are left, or `limit` have run. */
async function frames(limit = 10) {
  for (let i = 0; i < limit; i++) {
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  }
}

describe("ContextMenu, open from the start, hydrated (#374)", () => {
  it("hydrates without throwing, keeps the page, and places the menu at its area's corner", async () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(<Page />);
    document.body.append(host);
    const area = host.querySelector<HTMLElement>('[data-part="context-trigger"]')!;
    area.getBoundingClientRect = () => new DOMRect(208, 128, 864, 200);

    const uncaught: unknown[] = [];
    let root!: Root;
    await act(async () => {
      root = hydrateRoot(host, <Page />, {
        // React 19's; under 18 an uncaught error rejects the act() instead.
        onUncaughtError: (error: unknown) => uncaught.push(error),
        onCaughtError: (error: unknown) => uncaught.push(error),
      } as Parameters<typeof hydrateRoot>[2]);
    });
    mounted.push({ root, host });
    await frames();

    expect(uncaught).toEqual([]);
    // The server's page is still there, and the menu has moved into the portal.
    expect(host.querySelector("h1")?.textContent).toBe("Files");
    expect(host.querySelector('[data-part="context-trigger"]')).not.toBeNull();
    const positioner = document.body.querySelector<HTMLElement>(
      '[data-scope="menu"][data-part="positioner"]',
    );
    expect(positioner?.isConnected).toBe(true);
    expect(host.contains(positioner)).toBe(false);
    // Hung from the area's left edge rather than left a viewport above it, with
    // no `--x` or `--y`. (Above the corner or below it: jsdom has no layout, so
    // the window it flips within is empty.)
    expect(positioner?.style.getPropertyValue("--x")).toBe("208px");
    expect(positioner?.style.getPropertyValue("--y")).toMatch(/^\d+px$/);
  });
});
