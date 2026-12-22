/**
 * Safari, and every browser built on WebKit, does not focus a button, a radio
 * or a checkbox that is clicked: focus stays where it was, often on the page
 * itself, so the arrow keys that should move on from the clicked control do
 * nothing. Zag works round it in the parts the other three libraries render,
 * by focusing the control itself on the click in Safari, and these are the
 * same calls at the same moments.
 *
 * The test is zag's own (`isSafari` in `@zag-js/dom-query`): an Apple platform
 * and Apple's vendor string. Chrome and Firefox on a Mac report other vendors,
 * and they focus a clicked control already.
 */
export function isSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform;
  return /^(Mac|iPhone|iPad)/i.test(platform) && /apple/i.test(navigator.vendor);
}

/** In Safari, focuses the element whose listener received `event`. */
export function focusClickedInSafari(event: Event, options?: FocusOptions): void {
  focusInSafari(event.currentTarget as HTMLElement | null, options);
}

/** In Safari, focuses `element`, which a click on it did not. */
export function focusInSafari(
  element: HTMLElement | null | undefined,
  options?: FocusOptions,
): void {
  if (element && isSafari()) element.focus(options);
}
