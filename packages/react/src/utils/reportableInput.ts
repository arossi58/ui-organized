import type { CSSProperties, FocusEvent } from "react";
import { passFocus, visuallyHiddenStyle } from "@ui-organized/core";

/**
 * Props that turn Ark's `hidden` form input into one the browser can report.
 *
 * Ark hides the input of a RatingGroup, SignaturePad or TagsInput with the
 * `hidden` attribute, so a `required` one that is empty blocks the submit with
 * no message: the browser cannot focus it to say why. Visually hidden instead,
 * it can, and focus then moves on to `part`, the piece the person uses. Out of
 * the tab order and the accessibility tree, as before.
 */
export function reportableInput(scope: string, part: string) {
  return {
    hidden: false,
    tabIndex: -1,
    "aria-hidden": true,
    style: visuallyHiddenStyle as CSSProperties,
    onFocus: (event: FocusEvent<HTMLInputElement>) => passFocus(event.currentTarget, scope, part),
  } as const;
}
