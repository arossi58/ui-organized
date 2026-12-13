<script setup lang="ts">
import { useAttrs } from "vue";
import { Grid } from "@ui-organized/vue-blocks";

const attrs = useAttrs();
const cells = ["Cell 1", "Cell 2", "Cell 3", "Cell 4"];
</script>

<template>
  <Grid v-bind="$attrs"
    ><template v-for="cell in cells" :key="cell"
      ><li v-if="attrs.as === 'ul'">{{ cell }}</li
      ><div v-else>{{ cell }}</div></template
    ></Grid
  >
</template>
