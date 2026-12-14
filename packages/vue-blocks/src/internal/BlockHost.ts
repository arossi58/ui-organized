import { h, type FunctionalComponent } from "vue";

/**
 * Renders a block's host element by tag name.
 *
 * Blocks take `as` as a plain tag (`"footer"`, `"ul"`), so this calls `h()` with
 * the string, which always makes that element. `<component :is="as">` would
 * look the name up in the app's component registry first, so an app with a
 * global `Footer` component would get it in place of a `<footer>`, and one with
 * a global `Section` would recurse.
 */
export const BlockHost: FunctionalComponent<{ tag: string }> = (props, { attrs, slots }) =>
  h(props.tag, attrs, slots.default?.());
BlockHost.props = { tag: { type: String, required: true } };
BlockHost.inheritAttrs = false;
BlockHost.displayName = "BlockHost";
