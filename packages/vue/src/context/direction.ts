import { computed, hasInjectionContext, type ComputedRef } from "vue";
import { DEFAULT_LOCALE, useLocaleContext } from "@ark-ui/vue";
import type { Direction } from "@ui-organized/core";

/**
 * The direction the components here are laid out in: `"ltr"` unless a
 * `DirectionProvider` or an rtl locale says otherwise. Call it in `setup`,
 * like any `inject`.
 *
 * Outside `setup` (a `useDataTable` in a plain module, say) there is nothing to
 * inject from, and that reads as `"ltr"`, the same as a page with no provider.
 */
export function useDirection(): ComputedRef<Direction> {
  if (!hasInjectionContext()) return computed(() => "ltr");
  // eslint-disable-next-line react-hooks/rules-of-hooks -- a Vue inject, not a React hook
  const locale = useLocaleContext(DEFAULT_LOCALE);
  return computed(() => locale.value.dir);
}

/**
 * The locale the components here format in: the nearest Ark
 * `LocaleProvider`'s, `en-US` without one. Under a `DirectionProvider` with
 * no locale of its own it is the one that provider passes on (`en-Arab-US`),
 * which formats as `en-US` does. Call it in `setup`, like any `inject`.
 *
 * Outside `setup` there is nothing to inject from, and that reads as
 * `en-US`, the same as a page with no provider.
 */
export function useLocale(): ComputedRef<string> {
  if (!hasInjectionContext()) return computed(() => DEFAULT_LOCALE.value.locale);
  // eslint-disable-next-line react-hooks/rules-of-hooks -- a Vue inject, not a React hook
  const locale = useLocaleContext(DEFAULT_LOCALE);
  return computed(() => locale.value.locale);
}
