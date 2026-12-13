import { h, type Component, type FunctionalComponent, type PropType } from "vue";
import type { BlockLink } from "../types.js";

/** The key a list of links renders under: its `id`, or else its label. */
export function blockLinkKey(link: BlockLink): string {
  return link.id ?? link.label;
}

/**
 * Renders a block's `linkAs` with only the attributes that have a value.
 *
 * Button's `asChild` merges its own attributes into the link, among them the
 * anchor-only ones it leaves `undefined` (`href`, `target`, `rel`). A router
 * link such as `RouterLink` passes attributes through to the `<a>` it renders
 * after its own, so an `undefined` `href` would replace the one the router
 * resolved from `to`, and the link would have none. Dropping them here leaves
 * the router's own.
 */
export const LinkAsHost: FunctionalComponent<{ component: string | Component }> = (
  props,
  { attrs, slots },
) => {
  const defined: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined) defined[name] = value;
  }
  return h(props.component as Component, defined, slots);
};
LinkAsHost.props = {
  component: { type: [String, Object, Function] as PropType<string | Component>, required: true },
};
LinkAsHost.inheritAttrs = false;
LinkAsHost.displayName = "LinkAsHost";
