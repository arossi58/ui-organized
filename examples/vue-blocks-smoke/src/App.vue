<script setup lang="ts">
import { Container, Grid, Section } from "@ui-organized/vue-blocks";

const CELLS = ["Tokens", "Components", "Themes"];
</script>

<template>
  <main>
    <Section tone="inverse">
      <h2>Ship the page</h2>
      <Grid>
        <div v-for="cell in CELLS" :key="cell">{{ cell }}</div>
      </Grid>
    </Section>
    <Container>
      <p>Sections that follow your theme.</p>
    </Container>
  </main>
</template>
