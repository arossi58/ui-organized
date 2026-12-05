<!-- The steps an assistant took on its way to a reply. React's Trace renders the same markup. -->
<script setup lang="ts">
import { traceStyles } from "@ui-organized/core";
import "@ui-organized/core/components/Trace/Trace.css";

defineSlots<{ default?: () => unknown }>();
const rootClass = traceStyles();
</script>

<template>
  <ol :class="rootClass">
    <slot />
  </ol>
</template>
