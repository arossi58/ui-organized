<!-- An icon component, given to FeatureGrid directly: it needs no registered icon set. -->
<script lang="ts">
  let { size = 24 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
  <path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z" fill="currentColor" />
</svg>
