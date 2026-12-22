<script setup lang="ts">
import { Button, Divider, Toolbar, ToolbarGroup } from "@ui-organized/vue";

defineOptions({ inheritAttrs: false });
withDefaults(defineProps<{ more?: string[] }>(), { more: () => [] });
</script>

<template>
  <Toolbar v-bind="$attrs">
    <ToolbarGroup>
      <Button intent="ghost" size="sm">Bold</Button>
      <Button intent="ghost" size="sm">Italic</Button>
    </ToolbarGroup>
    <Divider orientation="vertical" />
    <Button intent="ghost" size="sm">Link</Button>
    <Button v-for="label in more" :key="label" intent="ghost" size="sm">{{ label }}</Button>
  </Toolbar>
</template>
