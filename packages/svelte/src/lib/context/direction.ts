import { useLocaleContext } from "@ark-ui/svelte";
import type { Direction } from "@ui-organized/core";

/**
 * The direction the components here are laid out in, as an accessor: "ltr"
 * unless a `DirectionProvider` or an rtl locale says otherwise. Call it while
 * the component initialises, like any context read.
 */
export function useDirection(): () => Direction {
  const locale = useLocaleContext();
  return () => locale().dir;
}
