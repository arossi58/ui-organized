<script setup lang="ts">
import { BarChart, LineChart } from "@ui-organized/vue-charts";
import { LINKED_BARS, LINKED_LINE } from "../linkedCharts.js";
</script>

<template>
  <LineChart v-bind="LINKED_LINE" />
  <BarChart v-bind="LINKED_BARS" />
</template>
