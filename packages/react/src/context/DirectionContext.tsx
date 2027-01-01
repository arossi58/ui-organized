import type { ReactNode } from "react";
import { LocaleProvider, useLocaleContext } from "@ark-ui/react";
import { localeForDirection } from "@ui-organized/core";
import type { Direction } from "@ui-organized/core";

export interface DirectionProviderProps {
  /** `"ltr"` (left to right) or `"rtl"` (right to left). */
  dir: Direction;
  children?: ReactNode;
}

/**
 * Writing direction for the components inside: `"rtl"` mirrors their layout,
 * glyphs and arrow keys.
 *
 * Set `dir` on `<html>` as well. The stylesheets are logical, so they follow
 * the page's own `dir`; this tells the interactive components, which stamp a
 * direction on their parts and decide which way an arrow key moves.
 *
 * ```tsx
 * <html lang="ar" dir="rtl">
 *   <DirectionProvider dir="rtl"><App /></DirectionProvider>
 * ```
 *
 * It renders no element. The components are built on Ark UI, which reads
 * direction from its locale, so this passes Ark's locale on (`en-US` when
 * none is set) in a script of the right direction: `en-Arab-US`, which
 * formats dates and numbers exactly as `en-US` does. An Ark `LocaleProvider`
 * whose locale is already in that direction (`ar`, `he-IL`) passes through
 * unchanged.
 */
export function DirectionProvider({ dir, children }: DirectionProviderProps) {
  const { locale } = useLocaleContext();
  return <LocaleProvider locale={localeForDirection(locale, dir)}>{children}</LocaleProvider>;
}

/** The direction the components inside are laid out in: `"ltr"` unless a `DirectionProvider` or an rtl locale says otherwise. */
export function useDirection(): Direction {
  return useLocaleContext().dir;
}

/**
 * The locale the components inside format in: the nearest Ark
 * `LocaleProvider`'s, `en-US` without one. Under a `DirectionProvider` with no
 * locale of its own it is the one that provider passes on (`en-Arab-US`),
 * which formats as `en-US` does.
 */
export function useLocale(): string {
  return useLocaleContext().locale;
}
