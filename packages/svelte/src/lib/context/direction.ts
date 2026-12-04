import { useLocaleContext } from "@ark-ui/svelte";
import type { Direction } from "@ui-organized/core";

/**
 * The direction the components here are laid out in, as an accessor: "ltr"
 * unless a `DirectionProvider` or an rtl locale says otherwise. Call it while
 * the component initialises, like any context read.
 *
 * Outside a component (a `createDataTable` in a `.svelte.ts` module, say) there
 * is no context to read, and Svelte throws for trying; that reads as "ltr",
 * the same as a page with no provider.
 */
export function useDirection(): () => Direction {
  let locale: ReturnType<typeof useLocaleContext>;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- a Svelte context read, not a React hook
    locale = useLocaleContext();
  } catch {
    return () => "ltr";
  }
  return () => locale().dir;
}
