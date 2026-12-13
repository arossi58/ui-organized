<!--
  A short announcement: a strip across the top of the page, a raised strip
  floating over it, or a card between sections. A message with an optional
  title, icon, link and countdown, and a button that dismisses it.

  Not a section: a region named "Announcement" (`regionLabel`), so a screen
  reader can find it and skip it. Dismissed, it hides itself; remembering
  that is the caller's, in `onDismiss`. Its countdown reads the clock only once
  mounted: the server's markup and the first render hold its place with an
  invisible Timer at zero, never started, so no time is printed that the
  reader's clock then changes. React's Banner renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    Button,
    FeaturedIcon,
    Icon,
    internalGlyph as glyph,
    Timer,
  } from "@ui-organized/svelte";
  import {
    BANNER_COUNTDOWN_PARTS,
    bannerRemaining,
    blockBannerStyles,
    blockContainerStyles,
    blockToneAttributes,
    cx,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import type { BannerProps } from "../../types.js";

  let {
    variant = "bar",
    tone = "default",
    title,
    message,
    icon,
    action,
    link,
    dismissible = false,
    onDismiss,
    dismissLabel = "Dismiss",
    countdown,
    onCountdownComplete,
    width = "lg",
    headingLevel = 2,
    regionLabel = "Announcement",
    as = "div",
    class: className,
    ...rest
  }: BannerProps = $props();

  let dismissed = $state(false);
  const card = $derived(variant === "card");
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // The time left when the page loaded, or `null` before it has: an effect
  // never runs on the server. Read again only when the end changes. Ended on
  // arrival, the countdown renders nothing and reports it once.
  const to = $derived(countdown?.to);
  const parts = $derived([...(countdown?.parts ?? BANNER_COUNTDOWN_PARTS)]);
  let startMs = $state<number | null>(null);
  $effect(() => {
    if (to === undefined) {
      startMs = null;
      return;
    }
    const remaining = bannerRemaining(to, Date.now());
    startMs = remaining;
    if (remaining === 0) untrack(() => onCountdownComplete?.());
  });
</script>

{#if !dismissed}
  <svelte:element
    this={as}
    {...rest}
    role="region"
    aria-label={named ? rest["aria-label"] : regionLabel}
    {...blockToneAttributes(tone === "brand" ? "default" : tone)}
    class={cx(
      blockBannerStyles({ variant, tone, dismissible }),
      card && blockContainerStyles({ width }),
      className,
    )}
  >
    <div class="block-banner__panel">
      <div class="block-banner__content">
        {#if card && icon != null}
          <span class="block-banner__icon"><FeaturedIcon {icon} size="md" /></span>
        {/if}
        <div class="block-banner__text">
          {#if card}
            {#if title != null}
              <svelte:element
                this={`h${headingLevel}`}
                class="block-banner__title text-strong-heading-small"
              >
                {title}
              </svelte:element>
            {/if}
            <p class="block-banner__message text-default-body-medium">{message}</p>
          {:else}
            <!-- The icon sits in the sentence's first line, so the two never part. -->
            <p class="block-banner__message text-default-body-medium">
              {#if icon != null}<span class="block-banner__icon"><Icon name={icon} size={20} /></span
                >{/if}{#if title != null}<strong class="block-banner__title">{title}</strong
                >{" "}{/if}{message}
            </p>
          {/if}
        </div>
        {#if countdown != null && startMs !== 0}
          <div class="block-banner__countdown">
            {#if startMs === null}
              <span class="block-banner__placeholder" aria-hidden="true">
                <Timer {parts} size={card ? "md" : "sm"} />
              </span>
            {:else}
              <Timer
                countdown
                {startMs}
                targetMs={0}
                autoStart
                {parts}
                size={card ? "md" : "sm"}
                onComplete={() => onCountdownComplete?.()}
              />
            {/if}
          </div>
        {/if}
        {#if action != null}
          <div class="block-banner__action">
            <BlockLinkButton link={action} render={link} intent="link" size={card ? "md" : "sm"} />
          </div>
        {/if}
      </div>
      {#if dismissible}
        <Button
          intent="ghost"
          size="sm"
          icon={glyph("close")}
          aria-label={dismissLabel}
          class="block-banner__dismiss"
          onclick={() => {
            dismissed = true;
            onDismiss?.();
          }}
        />
      {/if}
    </div>
  </svelte:element>
{/if}
