import { h, isVNode, type Component, type FunctionalComponent } from "vue";

/** Whether `<component :is>` can draw a value: a VNode, or a component. */
function drawable(value: unknown): value is Component {
  if (isVNode(value) || typeof value === "function") return true;
  return (
    typeof value === "object" &&
    value !== null &&
    ("setup" in value || "render" in value || "template" in value)
  );
}

/**
 * An item's own content, which a block draws when its slot for it is not
 * given, as React draws a node: a string or a number as text, and a VNode or a
 * component rendered. Anything else draws nothing, since it can only be
 * meant for the slot.
 */
export const ItemContent: FunctionalComponent<{ content: unknown }> = ({ content }) => {
  if (typeof content === "string" || typeof content === "number") return String(content);
  // An empty fragment, not null, which would leave a comment where React
  // leaves nothing.
  return drawable(content) ? h(content) : [];
};
ItemContent.props = ["content"];
