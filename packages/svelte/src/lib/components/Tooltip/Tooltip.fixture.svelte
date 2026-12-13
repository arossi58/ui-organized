<!--
  A tooltip whose trigger is the caller's own link, through `asChild`, one
  whose trigger is the tooltip's own button, and a disabled one given `asChild`.
-->
<script lang="ts">
  import Tooltip from "./Tooltip.svelte";
</script>

<div data-testid="projected">
  <Tooltip content="Rowan Hale" delay={0}>
    {#snippet asChild(props)}
      <a class="mine" href="/team/rowan" {...props()}>RH</a>
    {/snippet}
  </Tooltip>
</div>

<div data-testid="own">
  <Tooltip content="Iris Okafor" delay={0}>IO</Tooltip>
</div>

<div data-testid="disabled">
  <Tooltip content="Sam Whitby" disabled>
    {#snippet asChild(props)}
      <a href="/team/sam" {...props()}>SW</a>
    {/snippet}
  </Tooltip>
</div>
