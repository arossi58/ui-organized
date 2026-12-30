<!--
  What a route, or one region of it, shows while it loads: a spinner in the
  middle of its area, or a bar along its top edge.

  The indicator is a status named by `label`, so a screen reader says it once
  when it appears. With a `delay` it appears only if the load outlasts the
  wait, and never in the server's markup. Wrapped round children, it lies over
  them while it shows and marks them busy and inert; when the load ends they
  stay mounted in the same place, so nothing they hold is lost. React's
  PageLoader renders the same markup.
-->
<script lang="ts">
  import { Progress, Spinner } from "@ui-organized/svelte";
  import {
    blockPageLoaderStyles,
    cx,
    pageLoaderShowsAtOnce,
    startPageLoaderDelay,
  } from "@ui-organized/blocks-core";
  import type { PageLoaderProps } from "../../types.js";

  let {
    variant = "spinner",
    loading = true,
    delay = 0,
    label = "Loading",
    showLabel = false,
    fill = false,
    children,
    as = "div",
    class: className,
    ...rest
  }: PageLoaderProps = $props();

  // Whether this load's wait is over. It starts after mount only (an effect
  // never runs on the server), so the server's markup and the first render
  // agree, and starts again whenever the load or the delay changes.
  //
  // The effect reads the wait through a `$derived`, not the props themselves.
  // Props passed as a spread (`<PageLoader {...props} />`) are all read
  // through one object, so a change to any of them would run the effect
  // again, and its cleanup would stop the timer: a page that updates more
  // often than the delay never saw the loader (#379). A `$derived` that comes
  // out the same tells nothing downstream.
  const wait = $derived(loading && delay > 0 ? delay : 0);
  let waited = $state(false);
  $effect(() => {
    if (wait === 0) return;
    const stop = startPageLoaderDelay(wait, () => (waited = true));
    return () => {
      stop();
      waited = false;
    };
  });

  const wrapping = $derived(children != null);
  const active = $derived(pageLoaderShowsAtOnce(loading, delay) || (loading && waited));
</script>

{#if loading || wrapping}
  <svelte:element
    this={as}
    {...rest}
    class={cx(blockPageLoaderStyles({ variant, fill, wrapping, active }), className)}
  >
    {#if children}
      <div
        class="block-page-loader__content"
        aria-busy={active ? "true" : undefined}
        inert={active}
      >
        {@render children()}
      </div>
    {/if}
    {#if active}
      <div
        class="block-page-loader__indicator"
        role="status"
        aria-label={variant === "spinner" && showLabel ? undefined : label}
      >
        {#if variant === "bar"}
          <div class="block-page-loader__bar" aria-hidden="true">
            <Progress size="sm" />
          </div>
        {:else}
          <Spinner size="xl" decorative />
          {#if showLabel}
            <span class="block-page-loader__label text-default-body-medium">{label}</span>
          {/if}
        {/if}
      </div>
    {/if}
  </svelte:element>
{/if}
