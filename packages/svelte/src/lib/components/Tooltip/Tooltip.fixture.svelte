<!--
  A tooltip whose trigger is the caller's own link, through `asChild`, one
  whose trigger is the tooltip's own button, and a disabled one given `asChild`;
  then a Button given through `asChild` with a click of its own, and a Button
  left inside the tooltip's button, which a development build warns about.
-->
<script lang="ts">
  import Tooltip from "./Tooltip.svelte";
  import Button from "../Button/Button.svelte";

  let { onCopy = () => {} }: { onCopy?: () => void } = $props();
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

<div data-testid="button">
  <Tooltip content="Copy link" delay={0}>
    {#snippet asChild(props)}
      <Button intent="ghost" {...props({ onclick: onCopy })}>Copy</Button>
    {/snippet}
  </Tooltip>
</div>

<div data-testid="nested">
  <Tooltip content="Copy link" delay={0}>
    <Button intent="ghost">Copy</Button>
  </Tooltip>
</div>
