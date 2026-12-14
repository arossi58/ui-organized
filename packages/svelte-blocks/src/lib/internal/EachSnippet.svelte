<!--
  One snippet of no arguments per entry of `list`, each rendering `each` with
  that entry and its index, handed to `children` as an array: what a library
  component that takes a `content` snippet per entry (Marquee's items,
  Carousel's slides) needs from a block that draws every entry one way. React
  hands those components an element per entry, which carries its own props.

  Svelte has no public way to bind a snippet's arguments, and a snippet
  declared in an `{#each}` can't leave it. So each one is declared a level down
  a recursion, where its entry's index is in scope, and the last level renders
  `children` with all of them. It renders no element of its own. A change to the
  list's length remounts what `children` renders, which a marketing block's
  lists, set once, never meet.

  The library's Accordion hands its `content` snippet the item for this
  reason. Marquee and Carousel doing the same would make this unnecessary.
-->
<script lang="ts" generics="Entry">
  import type { Snippet } from "svelte";

  let {
    list,
    each,
    children,
  }: {
    list: readonly Entry[];
    each: Snippet<[Entry, number]>;
    children: Snippet<[Snippet[]]>;
  } = $props();
</script>

{#snippet bind(index: number, bound: Snippet[])}
  {#if index < list.length}
    {#snippet one()}{@render each(list[index]!, index)}{/snippet}
    {@render bind(index + 1, [...bound, one])}
  {:else}
    {@render children(bound)}
  {/if}
{/snippet}

{@render bind(0, [])}
