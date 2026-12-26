import { Component, booleanAttribute, computed, input } from "@angular/core";
import { clsx } from "clsx";
import {
  MARKER_ICON_SIZE,
  MARKER_TEXT_CLASS,
  markerStyles,
  type MarkerAlign,
  type MarkerVariant,
} from "@ui-organized/core";
import { UioIcon } from "../icons/icon.js";
import type { IconGlyph } from "../icons/glyph.js";
import type { IconName } from "../icons/icon.js";

export type { MarkerAlign, MarkerVariant };

/**
 * A line in a conversation that isn't a message: a date, an event or a state
 * such as "Vinny is typing".
 *
 * A component rather than a directive, because the text is wrapped: the label
 * is the element `pending` shimmers, and only a template can put the caller's
 * content inside it.
 *
 * ```html
 * <div uioMarker variant="separator">Today</div>
 * <div uioMarker align="start" pending>Vinny is typing</div>
 * ```
 */
@Component({
  selector: "div[uioMarker]",
  standalone: true,
  imports: [UioIcon],
  template: `<span [class]="contentClass">
    @if (icon(); as name) {
      <span uioIcon class="marker__icon" [name]="name" [size]="ICON_SIZE"></span>
    }
    <span class="marker__label"><ng-content /></span
  ></span>`,
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class]": "hostClass()",
    "[attr.role]": "live() ? 'status' : null",
  },
})
export class UioMarker {
  /**
   * `default` is plain text, `border` the text in an outlined pill and
   * `separator` the text between two rules, for a date that splits a log.
   */
  readonly variant = input<MarkerVariant>("default");
  /** `center` for events and dates, `start` or `end` for one side's state. */
  readonly align = input<MarkerAlign>("center");
  /** An icon before the text. It's decorative, so the text says it all. */
  readonly icon = input<IconName | IconGlyph | undefined>(undefined);
  /**
   * Announce changes to the text, as `role="status"`. Leave it off inside a
   * `role="log"`, which already announces what's added to it.
   */
  readonly live = input(false, { transform: booleanAttribute });
  /** Shimmer the text while the state lasts. Plain text with reduced motion. */
  readonly pending = input(false, { transform: booleanAttribute });

  protected readonly ICON_SIZE = MARKER_ICON_SIZE;
  protected readonly contentClass = clsx("marker__content", MARKER_TEXT_CLASS);
  protected readonly hostClass = computed(() =>
    markerStyles({ variant: this.variant(), align: this.align(), pending: this.pending() }),
  );
}
