<!-- A line in a conversation that isn't a message: a date, an event or a state. React's Marker renders the same markup. -->
<script lang="ts">
  import { clsx } from "clsx";
  import { MARKER_ICON_SIZE, MARKER_TEXT_CLASS, markerStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import type { MarkerProps } from "./Marker.types.js";
  import "@ui-organized/core/components/Marker/Marker.css";

  let {
    variant = "default",
    align = "center",
    icon,
    live = false,
    pending = false,
    children,
    class: className,
    ...rest
  }: MarkerProps = $props();
</script>

<div role={live ? "status" : undefined} class={clsx(markerStyles({ variant, align, pending }), className)} {...rest}>
  <span class={clsx("marker__content", MARKER_TEXT_CLASS)}>
    {#if icon}<Icon name={icon} size={MARKER_ICON_SIZE} class="marker__icon" />{/if}
    <span class="marker__label">{@render children?.()}</span>
  </span>
</div>
