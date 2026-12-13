<!--
  Vue's half of the marketing blocks' slot convention (the doc comment at the
  top of browser/fixtures/blockMarketing.ts): exactly this element, this class,
  this attribute and the text. React's is `paritySlot` in ../blockSlots.ts.
-->
<script setup lang="ts">
defineProps<{ name: string; text: string }>();
</script>

<template>
  <div class="parity-slot" :data-slot="name">{{ text }}</div>
</template>
