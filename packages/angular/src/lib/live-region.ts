/**
 * A screen-reader announcement region, built the way `@zag-js/live-region`
 * builds one, so a port can announce what the other three libraries' machines
 * announce, into the same element.
 *
 * zag 1.49's combobox opens two of these inside its root while the list is
 * open: an assertive one that names the highlighted option on Apple platforms,
 * where VoiceOver does not follow `aria-activedescendant` reliably, and a polite
 * one that reports how many results the query left. The parity gate compares
 * the regions like any other element, so the markup is reproduced exactly: a
 * visually hidden `<span data-live-announcer="true">` with `aria-live`,
 * `aria-atomic` and a matching `role`.
 *
 * The timing is zag's too. A region waits 200ms before its first message,
 * because Safari's VoiceOver misses changes to a region it has only just seen,
 * and every message is cleared first and written at least 100ms later, so a
 * repeat of the same text is still heard as a change.
 */

export type LiveRegionLevel = "polite" | "assertive";

export interface LiveRegion {
  /** Replace any pending message with this one, written after `delay` ms. */
  announce(message: string, delay?: number): void;
  /** Drop the pending message, if any. */
  cancel(): void;
  /** Cancel, and take the region out of the document. */
  destroy(): void;
}

const MIN_DELAY = 100;
const INITIAL_DELAY = 200;

const HIDDEN_STYLES: Partial<CSSStyleDeclaration> = {
  border: "0",
  clip: "rect(0 0 0 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: "0",
  position: "absolute",
  width: "1px",
  whiteSpace: "nowrap",
  wordWrap: "normal",
};

/**
 * Appends a region to `parent` now; it stays until `destroy`.
 *
 * In the browser only: a server's elements have no `dataset` (#375), and a
 * region in the server's markup would be an element the browser's render does
 * not have.
 */
export function createLiveRegion(parent: HTMLElement, level: LiveRegionLevel): LiveRegion {
  const doc = parent.ownerDocument;
  const win = doc.defaultView ?? window;
  let timer: number | undefined;
  let readyAt = 0;

  const createRegion = (): HTMLElement => {
    const el = doc.createElement("span");
    el.dataset["liveAnnouncer"] = "true";
    el.setAttribute("aria-live", level);
    el.setAttribute("aria-atomic", "true");
    el.setAttribute("role", level === "assertive" ? "alert" : "status");
    Object.assign(el.style, HIDDEN_STYLES);
    parent.appendChild(el);
    readyAt = Date.now() + INITIAL_DELAY;
    return el;
  };

  let region: HTMLElement | null = createRegion();

  const cancel = () => {
    if (timer !== undefined) win.clearTimeout(timer);
    timer = undefined;
  };

  return {
    announce(message, delay = 0) {
      cancel();
      if (!region?.isConnected) region = createRegion();
      const target = region;
      target.textContent = "";
      timer = win.setTimeout(
        () => {
          timer = undefined;
          target.textContent = message;
        },
        Math.max(delay, MIN_DELAY, readyAt - Date.now()),
      );
    },
    cancel,
    destroy() {
      cancel();
      region?.remove();
      region = null;
    },
  };
}

/**
 * zag's `isApple`: the platform, from User-Agent Client Hints where the browser
 * has them, names a Mac, an iPhone or an iPad.
 */
export function isApplePlatform(nav: Navigator | undefined): boolean {
  if (!nav) return false;
  const platform =
    (nav as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    nav.platform;
  const mac = /^Mac/i.test(platform);
  return (
    mac || /^iPhone/i.test(platform) || /^iPad/i.test(platform) || (mac && nav.maxTouchPoints > 1)
  );
}
