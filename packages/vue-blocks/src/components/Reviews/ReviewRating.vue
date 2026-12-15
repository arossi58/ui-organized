<!--
  A rating: RatingGroup's stars, to the nearest half, and the rating in words.
  The stars are a picture here, so they are `aria-hidden` and `inert` (a
  read-only RatingGroup still takes focus), and the words say it once.
-->
<script setup lang="ts">
import { RatingGroup } from "@ui-organized/vue";

defineProps<{ stars: number; max: number; label: string; size: "sm" | "lg" }>();
</script>

<template>
  <div class="block-reviews__rating">
    <span class="block-reviews__stars" aria-hidden="true" inert
      ><RatingGroup read-only allow-half :count="max" :model-value="stars" :size="size"
    /></span>
    <span class="block-reviews__sr">{{ label }}</span>
  </div>
</template>
