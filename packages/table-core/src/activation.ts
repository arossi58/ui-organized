/**
 * Which clicks on a row open it.
 *
 * A row with `onRowClick` or a detail panel opens on a click, and the row also
 * holds its own controls: the selection checkbox, the actions menu's button, an
 * inline editor, whatever a consumer's cell renders. A click on one of those
 * means that control and nothing more. Opening the row's details over the top
 * of it turns every one into a trap (#281).
 *
 * Framework-free, like ./settings-dom: it reads an event's target and the row
 * the listener sits on, so the four libraries decide this the same way.
 */

/** Anything a click can mean something to on its own. */
export const ROW_CONTROL_SELECTOR =
  "a, button, input, select, textarea, label, summary, [contenteditable], [role=button], [role=checkbox], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=option], [role=switch], [role=tab]";

/** The two parts of a click event this reads, so any framework's event fits. */
export interface RowClickEvent {
  /** Where the click landed. */
  target: EventTarget | null;
  /** The row element the listener is on. */
  currentTarget: EventTarget | null;
}

/** An element, without `instanceof`, which fails across documents. */
function isElement(node: unknown): node is Element {
  return !!node && (node as Node).nodeType === 1;
}

/**
 * Whether a click on a row was aimed at the row itself rather than at a
 * control inside it.
 *
 * A control *around* the row does not count: only one between the click and
 * the row does. A click from outside the row is not the row's either. That
 * happens in React, which bubbles events out of portals by component tree, so a
 * click on the actions menu's items, rendered in a popup far from the row,
 * still reaches the row's handler.
 */
export function isRowActivationClick(event: RowClickEvent): boolean {
  const { target, currentTarget: row } = event;
  if (!isElement(target) || !isElement(row) || !row.contains(target)) return false;
  const control = target.closest(ROW_CONTROL_SELECTOR);
  return !control || !row.contains(control);
}
