<!--
  A tooltip whose trigger is the caller's own link, through `asChild`, one
  whose trigger is the tooltip's own button, and a disabled one given `asChild`.
-->
<script lang="ts">
  import Tooltip from "./Tooltip.svelte";
</script>

<div data-testid="projected">
  <Tooltip content="Vinny Rossi" delay={0}>
    {#snippet asChild(props)}
      <a class="mine" href="/team/vinny" {...props()}>VR</a>
    {/snippet}
  </Tooltip>
</div>

<div data-testid="own">
  <Tooltip content="Silvio Dante" delay={0}>SD</Tooltip>
</div>

<div data-testid="disabled">
  <Tooltip content="Tony Soprano" disabled>
    {#snippet asChild(props)}
      <a href="/team/tony" {...props()}>TS</a>
    {/snippet}
  </Tooltip>
</div>
