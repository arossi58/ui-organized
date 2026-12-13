<!--
  A block's link, as the library's Button (`link-neutral` unless the block says
  otherwise): a plain `<a href>`, or the caller's own element through the
  block's `link` snippet, which takes the Button's props the way Button's own
  `asChild` hands them over. React's `blockLink()` (react-blocks'
  internal/link.tsx) renders the same markup.

  `data-block-link` marks it for blocks that react to a link being followed,
  such as HeaderNav closing its sheet.
-->
<script lang="ts">
  import { Button, type ButtonPropsFn } from "@ui-organized/svelte";
  import type { BlockLinkButtonProps } from "./types.js";

  let { link, render, intent = "link-neutral", size }: BlockLinkButtonProps = $props();

  // Button's props always name `href`, `target`, `disabled` and the rest, unset
  // ones included. Spread after the caller's own `href`, an unset one would
  // remove it, so the caller gets only the props that are set.
  const setOnly =
    (props: ButtonPropsFn): ButtonPropsFn =>
    () =>
      Object.fromEntries(Object.entries(props()).filter(([, value]) => value !== undefined));
</script>

{#if render}
  <Button
    {intent}
    {size}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={link.onClick}
  >
    {#snippet asChild(props)}{@render render(link, setOnly(props))}{/snippet}
  </Button>
{:else}
  <Button
    {intent}
    {size}
    href={link.href}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={link.onClick}
  >
    {link.label}
  </Button>
{/if}
