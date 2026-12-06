<!--
  Heading for the popover, and the thing that names it.

  Ark gives the content `role="dialog"`, which needs an accessible name; it
  points at this part when one is rendered. A popover with neither a title nor an
  `aria-label` on its content reaches a screen reader as an unnamed dialog.

  ── Why the element is pinned ───────────────────────────────────────────────

  Ark has changed this part's default element more than once: an `<h2>` in
  `@ark-ui/svelte` 5.24, a `<div>` in React and Vue 5.37 to 5.39, and an `<h2>`
  again in every package from React and Vue 5.40 and Svelte 5.25. The heading
  carries UA margins and font sizing that a `<div>` does not, so leaving the
  choice to Ark means this library lays out differently from the others
  whenever the packages disagree, against a stylesheet they all share.

  Pinning it with `asChild` makes the element ours rather than whichever Ark
  version happens to be installed, which is the point, since the packages
  deliberately do not move in lockstep. It is pinned to the `<h2>` that React
  and Vue now render.
-->
<script lang="ts">
  import { Popover as ArkPopover } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import type { PopoverTitleProps } from "./Popover.types.js";

  let { class: className, children, ...rest }: PopoverTitleProps = $props();
</script>

<ArkPopover.Title {...rest}>
  {#snippet asChild(project)}
    <h2 {...project()} class={clsx("popover__title", "text-strong-body-large", className)}>
      {@render children?.()}
    </h2>
  {/snippet}
</ArkPopover.Title>
