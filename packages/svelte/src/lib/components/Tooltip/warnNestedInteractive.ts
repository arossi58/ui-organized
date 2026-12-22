/**
 * Warn that a Tooltip's own button holds something interactive (#209).
 *
 * React and Vue make a single element child the trigger by looking at it before
 * it renders. A snippet can't be looked at, so this Tooltip always wraps
 * `children` in a button of its own, and `<Tooltip><Button /></Tooltip>` renders
 * a button inside a button: invalid HTML, two tab stops and two accessible names
 * for one control, and nothing on screen to say so. `asChild` is the fix, and
 * this says so, once the wrapper is in the document to be read.
 *
 * In its own `.ts` module, as `warnMissingIconSet` is, so that `process.env` is
 * read where the package's declaration build accepts it.
 */

/**
 * What a `<button>` may not contain: HTML's interactive content, and any
 * element with a `tabindex`.
 */
const INTERACTIVE =
  'a[href], audio[controls], button, details, embed, iframe, img[usemap], input:not([type="hidden"]), ' +
  "label, select, textarea, video[controls], [tabindex]";

export function warnNestedInteractive(trigger: HTMLElement): void {
  if (process.env.NODE_ENV === "production") return;
  const inner = trigger.querySelector(INTERACTIVE);
  if (!inner) return;
  console.warn(
    `[@ui-organized/svelte] <Tooltip> puts its children inside a <button> of its own, ` +
      `and these hold a <${inner.tagName.toLowerCase()}>: a button inside a button is ` +
      `invalid HTML, with two tab stops and two names for one control. Make that element ` +
      `the trigger instead, through \`asChild\`:\n\n` +
      `  {#snippet asChild(props)}\n` +
      `    <Button {...props({ onclick })}>…</Button>\n` +
      `  {/snippet}`,
    trigger,
  );
}
