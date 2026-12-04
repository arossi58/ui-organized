<!--
  A collapsible whose trigger is projected onto the library Button through
  `asChild`, and one whose trigger is its own button.
-->
<script lang="ts">
  import Button from "../Button/Button.svelte";
  import Collapsible from "./Collapsible.svelte";
  import CollapsibleContent from "./CollapsibleContent.svelte";
  import CollapsibleTrigger from "./CollapsibleTrigger.svelte";
</script>

<div data-testid="projected">
  <Collapsible>
    <CollapsibleTrigger class="mine">
      {#snippet asChild(props)}
        <Button intent="secondary" size="sm" {...props()}>Show more</Button>
      {/snippet}
    </CollapsibleTrigger>
    <CollapsibleContent>Details</CollapsibleContent>
  </Collapsible>
</div>

<div data-testid="own">
  <Collapsible>
    <CollapsibleTrigger>Show more</CollapsibleTrigger>
    <CollapsibleContent>Details</CollapsibleContent>
  </Collapsible>
</div>
