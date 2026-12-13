import { isValidElement, type ReactNode } from "react";

/**
 * The words in a React node, for the search to match: its strings and
 * numbers, and its elements' children, each part a word apart. A port's names
 * are strings already, so only React needs this.
 */
export function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string") return node;
  if (typeof node === "number" || typeof node === "bigint") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}
