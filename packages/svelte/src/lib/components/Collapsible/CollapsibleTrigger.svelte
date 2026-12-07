<!--
  Button that toggles the panel. Pass `asChild` to project a custom element.

  A projected element keeps its own look: it gets the trigger's behaviour and
  ARIA and the caller's class, but not the trigger's classes, as in React.
  `.collapsible__trigger` strips a background and padding, and
  `text-emphasis-body-large` outranks a Button's text class, so a projected
  Button used to lose its look.
-->
<script lang="ts">
  import { Collapsible as ArkCollapsible } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import type { CollapsibleTriggerProps } from "./Collapsible.types.js";

  let {
    asChild: project,
    class: className,
    children,
    ...rest
  }: CollapsibleTriggerProps = $props();

  const triggerClass = $derived(
    clsx("collapsible__trigger", "text-emphasis-body-large", className),
  );
</script>

{#if project}
  <!--
    The class is passed only when there is one. Passed as `class: undefined`,
    it reached the snippet's props, and the usual Svelte spelling,
    `<button class="mine" {...props()}>`, then lost "mine" to the spread.
  -->
  <ArkCollapsible.Trigger {...className ? { class: className } : {}} {...rest}>
    {#snippet asChild(props)}{@render project(props)}{/snippet}
  </ArkCollapsible.Trigger>
{:else}
  <ArkCollapsible.Trigger class={triggerClass} {...rest}>
    {@render children?.()}
  </ArkCollapsible.Trigger>
{/if}
