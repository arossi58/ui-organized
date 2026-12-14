<script setup lang="ts">
import { Changelog } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityChangelogRelease } from "../../../browser/fixtures/blockChangelog.js";
import ParitySlot from "./ParitySlot.vue";
// A change's link is an icon, a glyph resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockChangelog.ts.
// Each release's `content` stays on it; the block runs `#release-content` only
// for the releases that have one.
defineProps<{ slots?: ParitySlots; releases: ParityChangelogRelease[] }>();
</script>

<template>
  <Changelog v-bind="$attrs as any" :releases="releases">
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template #release-content="{ release }"
      ><ParitySlot name="item-content" :text="(release as ParityChangelogRelease).content!"
    /></template>
  </Changelog>
</template>
