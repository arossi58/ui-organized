<script setup lang="ts">
import { Label } from "@ui-organized/vue";

defineOptions({ inheritAttrs: false });
defineProps<{ htmlFor?: string }>();
</script>

<template>
  <Label :for="htmlFor" v-bind="$attrs">Email address</Label>
</template>
