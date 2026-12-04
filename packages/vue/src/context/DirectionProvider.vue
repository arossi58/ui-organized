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
<script setup lang="ts">
import { computed } from "vue";
import { DEFAULT_LOCALE, LocaleProvider, useLocaleContext } from "@ark-ui/vue";
import { localeForDirection } from "@ui-organized/core";
import type { DirectionProviderProps } from "./DirectionProvider.types.js";

const props = defineProps<DirectionProviderProps>();
const outer = useLocaleContext(DEFAULT_LOCALE);
const locale = computed(() => localeForDirection(outer.value.locale, props.dir));
</script>

<template>
  <LocaleProvider :locale="locale">
    <slot />
  </LocaleProvider>
</template>
