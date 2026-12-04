import { computed, type ComputedRef } from "vue";
import { DEFAULT_LOCALE, useLocaleContext } from "@ark-ui/vue";
import type { Direction } from "@ui-organized/core";

/**
 * The direction the components here are laid out in: `"ltr"` unless a
 * `DirectionProvider` or an rtl locale says otherwise. Call it in `setup`,
 * like any `inject`.
 */
export function useDirection(): ComputedRef<Direction> {
  const locale = useLocaleContext(DEFAULT_LOCALE);
  return computed(() => locale.value.dir);
}
