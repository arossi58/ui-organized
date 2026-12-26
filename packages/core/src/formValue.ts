/**
 * What a form control puts in its form, shared by all four libraries.
 *
 * Several components submit the text they show rather than the value behind
 * it: a formatted NumberField sends `$1,299.50`, a DatePicker `03/14/2026`, a
 * Combobox its option's label, a TagsInput every tag joined into one string.
 * `formValue="data"` sends the value instead. It is opt-in in 6.x, because
 * servers may already parse today's text, and becomes the default in 7.0.
 */
export type FormValue = "text" | "data";

/**
 * A number as a form sends it: `1299.5`, or empty for no number. What
 * `<input type="number">` would send, so a server reads it the same way.
 */
export function numberFormValue(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "";
}

/**
 * A rating as a form sends it: the rating, or empty while unrated.
 *
 * Ark's machine says "unrated" with -1 and Angular's with 0. Neither is a
 * rating, and a server reads `-1` as an answer; an empty value is what an
 * unanswered field sends, and what lets `required` block the submit.
 */
export function ratingFormValue(value: number | null | undefined): string {
  return typeof value === "number" && value > 0 ? String(value) : "";
}

/**
 * A DatePicker's ISO dates as a form sends them with `formValue="data"`: one
 * entry per date.
 *
 * A single date is always one entry, empty for none, as one date input sends.
 * A range is always two, start then end, as DateRangeInput sends. Multiple
 * dates send one entry each and nothing while none are picked, as a multiple
 * select does.
 */
export function dateFormValues(
  dates: readonly string[],
  selectionMode: "single" | "multiple" | "range" = "single",
): string[] {
  if (selectionMode === "multiple") return [...dates];
  if (selectionMode === "range") return [dates[0] ?? "", dates[1] ?? ""];
  return [dates[0] ?? ""];
}

/**
 * Hidden from sight but still in the layout, so the browser can focus a form
 * control and point its "fill out this field" message at it. The same style
 * zag gives Select's native `<select>`.
 *
 * A control hidden with `display: none` or the `hidden` attribute can still
 * fail `required`, but the browser cannot focus it, so the form refuses to
 * submit and nothing on screen says why.
 */
export const visuallyHiddenStyle: Readonly<Record<string, string>> = {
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

/** `visuallyHiddenStyle` as a `style` attribute, for Svelte and Angular templates. */
export const VISUALLY_HIDDEN_CSS =
  "border:0;clip:rect(0 0 0 0);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap;word-wrap:normal";

/**
 * Moves focus from a visually-hidden form control to the part a person uses,
 * as zag's Select does from its native `<select>` to its trigger.
 *
 * The browser focuses the first invalid control when it blocks a submit. For
 * a control the person never touches (a RatingGroup's, a TagsInput's), that
 * is where focus has to leave from: `part` is found inside the component's
 * own root, the nearest `[data-scope=scope][data-part=root]`.
 */
export function passFocus(from: FocusSource, scope: string, part: string): void {
  const root = from.closest(`[data-scope="${scope}"][data-part="root"]`);
  (root?.querySelector(part) as Focusable | null | undefined)?.focus({ preventScroll: true });
}

/** The DOM this needs, typed structurally: core builds without the DOM library. */
interface FocusSource {
  closest(selector: string): { querySelector(selector: string): unknown } | null;
}

interface Focusable {
  focus(options?: { preventScroll?: boolean }): void;
}
