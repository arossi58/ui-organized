<!--
  Writing direction for the components inside: "rtl" mirrors their layout,
  glyphs and arrow keys.

  Set `dir` on <html> as well. The stylesheets are logical, so they follow the
  page's own `dir`; this tells the interactive components, which stamp a
  direction on their parts and decide which way an arrow key moves.

      <DirectionProvider dir="rtl">...</DirectionProvider>

  It renders no element. The components are built on Ark UI, which reads
  direction from its locale, so this passes Ark's locale on (en-US when none is
  set) in a script of the right direction: en-Arab-US, which formats dates and
  numbers exactly as en-US does. An Ark LocaleProvider whose locale is already
  in that direction (ar, he-IL) passes through unchanged.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { LocaleProvider, useLocaleContext } from "@ark-ui/svelte";
  import { localeForDirection, type Direction } from "@ui-organized/core";

  interface DirectionProviderProps {
    /** "ltr" (left to right) or "rtl" (right to left). */
    dir: Direction;
    children: Snippet;
  }

  let { dir, children }: DirectionProviderProps = $props();

  const outer = useLocaleContext();
  const locale = $derived(localeForDirection(outer().locale, dir));
</script>

<LocaleProvider {locale}>
  {@render children()}
</LocaleProvider>
