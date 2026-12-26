<!--
  An open popover whose close control is one of the shapes a caller writes:
  text, text on a projected Button, an icon alone, a decorative glyph hidden
  from assistive technology, text with the caller's own label, or nothing yet.
-->
<script lang="ts">
  import Button from "../Button/Button.svelte";
  import Popover from "./Popover.svelte";
  import PopoverClose from "./PopoverClose.svelte";
  import PopoverContent from "./PopoverContent.svelte";
  import PopoverTrigger from "./PopoverTrigger.svelte";

  let { close }: { close: "text" | "projected" | "icon" | "hidden" | "own-label" | "empty" } =
    $props();
</script>

<Popover defaultOpen>
  <PopoverTrigger>Open</PopoverTrigger>
  <PopoverContent>
    {#if close === "text"}
      <PopoverClose>Done</PopoverClose>
    {:else if close === "projected"}
      <PopoverClose>
        {#snippet asChild(props)}
          <Button intent="secondary" {...props()}>Got it</Button>
        {/snippet}
      </PopoverClose>
    {:else if close === "icon"}
      <PopoverClose><svg aria-hidden="true"></svg></PopoverClose>
    {:else if close === "hidden"}
      <PopoverClose><span aria-hidden="true">×</span></PopoverClose>
    {:else if close === "own-label"}
      <PopoverClose aria-label="Dismiss tips">Done</PopoverClose>
    {:else}
      <PopoverClose />
    {/if}
  </PopoverContent>
</Popover>
