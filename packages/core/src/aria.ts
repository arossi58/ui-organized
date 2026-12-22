/**
 * Dropping an ARIA attribute that a headless machine supplied.
 *
 * Ark parts merge their machine props with ours through zag's `mergeProps`,
 * which treats `undefined` as "the caller didn't set this" and keeps the
 * machine's value:
 *
 * ```js
 * result[key] = props[key] !== undefined ? props[key] : result[key]
 * ```
 *
 * `null` passes that test, and React omits an attribute whose value is `null`.
 * So `null` — not `undefined` — is how a facade sheds an attribute the machine
 * emitted, and this constant is what lets it be spelled against React's
 * `string | undefined` ARIA prop types.
 *
 * Used where a machine points at a part we don't render: an unlabelled control
 * whose `aria-labelledby` would dangle, or a closed popup trigger whose
 * `aria-controls` names content that isn't mounted. A dangling IDREF is an ARIA
 * error (axe's `aria-valid-attr-value`) and it costs the control its accessible
 * name, because the reference wins over any `aria-label` beside it.
 *
 * This lives here because the *reason* it works is zag's `mergeProps`, which is
 * shared by every Ark framework package — but the *other* half is the renderer
 * dropping a `null` attribute, which is a per-framework guarantee. React does.
 * Vue and Svelte 5 are believed to, and Angular's host bindings are a different
 * mechanism entirely. Each framework library must assert this with axe before
 * relying on it: the failure is silent, and it costs a control its accessible
 * name rather than throwing.
 */
export const OMIT_ARIA = null as unknown as undefined;

/**
 * `aria-controls` for a popup trigger, dropped while the popup is closed.
 *
 * Ark keeps the attribute on the trigger at all times, but the content it names
 * is only mounted while the popup is open, so the reference resolves to nothing
 * the rest of the time. In that state `aria-haspopup` and `aria-expanded`
 * already say everything a screen reader needs; the id is worth pointing at
 * only once there is something at the other end of it.
 *
 * Spread before `{...props}` so a caller-supplied `aria-controls` still wins.
 */
export function popupControls(open: boolean) {
  return { "aria-controls": open ? undefined : OMIT_ARIA };
}

/**
 * The Clipboard trigger's accessible name: the words on it.
 *
 * WCAG 2.5.3, Label in Name. An `aria-label` *replaces* the name a button's
 * content would give it, so it has to contain the text the button shows — a
 * voice-control user says the word they see. Ark's own label is a fixed
 * "Copy to clipboard", which held only while the visible text was the default
 * "Copy": a `copyLabel` of "Copy URL", or any translation, left the button
 * answering to a name nobody could read off it.
 *
 * So the name follows the label props, and flips with the copied state as the
 * text does. An empty label is the one case that shows no text, and it keeps
 * Ark's wording rather than leaving the button unnamed.
 */
export function clipboardTriggerLabel(copied: boolean, copyLabel: string, copiedLabel: string) {
  const shown = (copied ? copiedLabel : copyLabel).trim();
  return shown || (copied ? "Copied to clipboard" : "Copy to clipboard");
}

/**
 * `aria-label` for a close control whose content the caller supplies.
 *
 * Same rule as above, from the other side. Ark gives the popover's close
 * trigger `aria-label="close"`, which replaced whatever the button said: "Done"
 * and "Got it" answered only to "close". A control whose content names it is
 * left to that name, so the label is dropped; one whose content names nothing,
 * an icon alone, still needs a name and gets "Close".
 *
 * `contentName` is what `watchContentName` (`@ui-organized/core/content-name`)
 * reads from the mounted control; `null` before it has been read, which keeps
 * the label. Spread before the caller's props, so an `aria-label` of theirs
 * still wins.
 */
export function closeTriggerLabel(contentName: string | null | undefined) {
  return { "aria-label": contentName?.trim() ? OMIT_ARIA : "Close" };
}
