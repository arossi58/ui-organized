<!--
  Left and right, for a table wider than its viewport.

  The scrollbar is the primary affordance; this is the *visible* one. A mouse
  with no horizontal wheel, a thin overlay scrollbar that only paints while it is
  moving, and a pinned first column that makes a half-cut column at the edge look
  deliberate all leave "there are more columns over there" as something the user
  has to guess at.

  Hidden rather than disabled when everything fits: a pair of permanently dead
  buttons in every toolbar is worse noise than no buttons at all. At the ends of
  the scroll they *are* disabled — the same call `Pagination` makes for its own
  prev/next, so the two read the same way.
-->
<script lang="ts">
  import { clsx } from "clsx";
  import { Button } from "@ui-organized/svelte";
  import { getTable } from "../../core/tableContext.js";
  import { internalGlyph as glyph } from "@ui-organized/svelte";

  let {
    leftLabel = "Scroll left",
    rightLabel = "Scroll right",
    class: className,
  }: { leftLabel?: string; rightLabel?: string; class?: string } = $props();

  const table = getTable();
  const scroll = $derived(table.scroll.state);
</script>

<!--
  Grouped, and tighter than the toolbar's own gap: two halves of one control
  rather than two more buttons in the row. Always rendered and `hidden` when
  nothing is off the edge, so it can animate out as well as in (toolbar.css) —
  hidden, it is as absent to a screen reader and the tab order as an unmounted
  one.
-->
<div class={clsx("data-table__scroll-buttons", className)} hidden={!scroll.overflowing}>
  <Button
    intent="secondary"
    size={table.size}
    icon={glyph("chevron-left")}
    aria-label={leftLabel}
    disabled={!scroll.canScrollLeft}
    onclick={() => table.scroll.by(-1)}
  />
  <Button
    intent="secondary"
    size={table.size}
    icon={glyph("chevron-right")}
    aria-label={rightLabel}
    disabled={!scroll.canScrollRight}
    onclick={() => table.scroll.by(1)}
  />
</div>
