import { Comment, Fragment, Text, type VNode } from "vue";

/**
 * Whether a slot's render drew anything: a slot whose template is all `v-if`
 * branches not taken returns only comments, which React's equivalent (a
 * function returning nothing) never draws. A block that draws a wrapper or a
 * fallback only when a per-item slot has content asks this first.
 */
export function drawsSomething(nodes: VNode[] | undefined): nodes is VNode[] {
  return (nodes ?? []).some((node) => {
    if (node.type === Comment) return false;
    if (node.type === Fragment) return drawsSomething(node.children as VNode[]);
    if (node.type === Text) return String(node.children ?? "").trim() !== "";
    return true;
  });
}
