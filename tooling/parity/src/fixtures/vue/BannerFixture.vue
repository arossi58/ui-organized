<script setup lang="ts">
import { Banner } from "@ui-organized/vue-blocks";
// The icon is a name, resolved through the stub icon set; so is the dismiss glyph.
import "./vueIcons.js";
// Banner has no slots: see blockBanner.ts.
</script>

<template>
  <Banner v-bind="$attrs as any" />
</template>
