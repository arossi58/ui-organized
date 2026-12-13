<!--
  Type for rich text, such as an article's body from Markdown or a CMS: its
  headings, paragraphs, lists, quotes, code, rules, tables and figures.

  Not a section: put it in one, or in a Container or a card. It fills its
  column, so a narrow column (a Section of width `sm`) keeps the lines short
  enough to read. It styles only those elements as its direct children, so a
  component placed among them keeps its own look, and only links, code and
  images with no class of their own, as Markdown writes them.

  Pass the article as children, or a CMS's string through `{@html}` once it has
  been sanitised. React's Prose renders the same markup.
-->
<script lang="ts">
  import { blockProseStyles, cx } from "@ui-organized/blocks-core";
  import type { ProseProps } from "../../types.js";

  let { size = "md", as = "div", class: className, children, ...rest }: ProseProps = $props();
</script>

<svelte:element this={as} {...rest} class={cx(blockProseStyles({ size }), className)}>
  {@render children?.()}
</svelte:element>
