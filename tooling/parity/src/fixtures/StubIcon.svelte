<!-- Outline cut of the fake icon library. See stubIconSet.ts. -->
<script lang="ts">
  // The rest land on the <svg>, as a real icon component's do: `aria-hidden`
  // is one, and every library's Icon passes it.
  let {
    size,
    strokeWidth,
    ...rest
  }: { size?: number; strokeWidth?: number } & Record<string, unknown> = $props();
</script>

<svg {...rest} data-cut="outline" data-size={size} data-stroke={strokeWidth}></svg>
