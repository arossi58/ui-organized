import { h, type Component } from "vue";
import { DirectionProvider } from "@ui-organized/vue";

/**
 * Vue's root, built the same way on both sides: a mismatch here would be the
 * harness's, not the library's. Kept out of shared.ts, which the spec imports
 * in Node, where the Vue library's stylesheet imports cannot load.
 */
export function vueRoot(
  fixture: unknown,
  props: Record<string, unknown>,
  dir: "ltr" | "rtl",
): Component {
  const tree = () => h(fixture as never, props);
  return { render: dir === "rtl" ? () => h(DirectionProvider, { dir: "rtl" }, tree) : tree };
}
