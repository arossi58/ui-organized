<script setup lang="ts">
import { Prose } from "@ui-organized/vue-blocks";
import { PROSE_ARTICLE as A } from "../../../browser/fixtures/blockMarketing.js";
</script>

<!-- PROSE_ARTICLE, written out as elements: see blockMarketing.ts. -->
<template>
  <Prose v-bind="$attrs"
    ><h2>{{ A.heading }}</h2>
    <p>
      {{ A.body }} <a :href="A.link.href">{{ A.link.label }}</a>
    </p>
    <ul>
      <li v-for="item in A.items" :key="item">{{ item }}</li>
    </ul>
    <blockquote>
      <p>{{ A.quote }}</p>
    </blockquote></Prose
  >
</template>
