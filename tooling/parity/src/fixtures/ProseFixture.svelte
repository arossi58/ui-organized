<script lang="ts">
  import { Prose } from "@ui-organized/svelte-blocks";
  import { PROSE_ARTICLE as A } from "../../browser/fixtures/blockMarketing.js";
  // `as` is React's `render`, and the block's own prop here.
  let { ...props }: Record<string, any> = $props();
</script>

<!-- PROSE_ARTICLE, written out as elements: Prose styles only its direct children. -->
<Prose {...props}
  ><h2>{A.heading}</h2>
  <p>{A.body} <a href={A.link.href}>{A.link.label}</a></p>
  <ul>
    {#each A.items as item (item)}<li>{item}</li>{/each}
  </ul>
  <blockquote><p>{A.quote}</p></blockquote></Prose
>
