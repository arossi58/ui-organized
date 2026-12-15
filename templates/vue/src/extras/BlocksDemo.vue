<!-- src/extras/BlocksDemo.vue -->
<script setup lang="ts">
import { Button } from '@ui-organized/vue'
import { FeatureGrid, Hero } from '@ui-organized/vue-blocks'

const FEATURES = [
  {
    title: 'Your theme',
    description:
      "Blocks are built from the library's own components, so a new theme restyles them too.",
  },
  {
    title: 'Any width',
    description:
      'Each section lays out against its container, not the window, so it fits a sidebar as well as a full page.',
  },
  {
    title: 'Plain markup',
    description:
      'Headings, lists and links in reading order, so a screen reader meets the page as written.',
  },
]
</script>

<template>
  <Hero
    :heading-level="2"
    padding="md"
    title="Pages from UI Organized blocks"
    description="Hero and FeatureGrid are two of the page sections in @ui-organized/vue-blocks."
  >
    <template #actions>
      <Button intent="primary">Get started</Button>
      <Button intent="secondary">See every block</Button>
    </template>
  </Hero>
  <FeatureGrid padding="md" variant="cards" title="What every block brings" :items="FEATURES" />
</template>
