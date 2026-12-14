import { cx } from "@ui-organized/blocks-core";

type ClassValue = Parameters<typeof cx>[number];

/**
 * A block host's attributes, merged as React's `renderHost` merges them: the
 * caller's fall-through attributes, then the block's own (which win, such as
 * `data-tone`), with the block's classes first and the caller's `class` after.
 *
 * Every block sets `inheritAttrs: false` and binds this instead, because Vue's
 * own fall-through puts the caller's attributes last, over the block's.
 */
export function hostAttrs(
  attrs: Record<string, unknown>,
  className: string,
  own: Record<string, unknown> = {},
): Record<string, unknown> {
  return { ...attrs, ...own, class: cx(className, attrs.class as ClassValue) };
}

/**
 * Whether the caller names the block itself, with `aria-label` or
 * `aria-labelledby`, in which case the block leaves its own
 * `aria-labelledby` (pointing at its title) off, as React's blocks do.
 */
export function namedByCaller(attrs: Record<string, unknown>): boolean {
  return attrs["aria-label"] != null || attrs["aria-labelledby"] != null;
}
