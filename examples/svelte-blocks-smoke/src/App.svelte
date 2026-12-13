<script lang="ts">
  import { Container, Grid, Section } from "@ui-organized/svelte-blocks";

  const CELLS = ["Plan", "Build", "Ship"];
</script>

<main>
  <Section tone="inverse" aria-labelledby="smoke-title">
    <h2 id="smoke-title">Blocks smoke</h2>
    <Grid>
      {#each CELLS as cell (cell)}
        <div>{cell}</div>
      {/each}
    </Grid>
  </Section>
  <Container>
    <p>A bare Container between sections.</p>
  </Container>
</main>
