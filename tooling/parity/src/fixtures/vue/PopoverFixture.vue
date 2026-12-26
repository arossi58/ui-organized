<script setup lang="ts">
import {
  Popover, PopoverTrigger, PopoverContent, PopoverTitle, PopoverDescription, PopoverClose,
} from "@ui-organized/vue";
withDefaults(defineProps<{ contentProps?: Record<string, unknown>; closeText?: string }>(), {
  closeText: "Close",
});
</script>

<template>
  <Popover v-bind="$attrs">
    <PopoverTrigger>Open</PopoverTrigger>
    <PopoverContent v-bind="contentProps">
      <PopoverTitle>Title</PopoverTitle>
      <PopoverDescription>Description</PopoverDescription>
      <PopoverClose>{{ closeText }}</PopoverClose>
    </PopoverContent>
  </Popover>
</template>
