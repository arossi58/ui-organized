import type { ParitySlots } from "../blockMarketing.js";

/**
 * Angular's half of the marketing blocks' slot convention (the doc comment at
 * the top of `../blockMarketing.ts`): a case's `slots`, for the fixture's
 * template to write each present slot as
 *
 * ```html
 * @if (s["media"] != null) {
 *   <div uioSplitSectionMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
 * }
 * ```
 *
 * The marker directive (`uioSplitSectionMedia`) is how a block finds its slot,
 * and a slot absent from `slots` projects nothing at all. A template can't be
 * built by a function, so this is the one helper and the `@if` the pattern.
 */
export function slotsOf(props: Record<string, any>): ParitySlots {
  return (props["slots"] as ParitySlots | undefined) ?? {};
}
