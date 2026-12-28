<!--
  One titled group of settings: a heading and a line of context beside or
  above the caller's controls, and a footer that knows whether there are
  unsaved changes.

  The block draws no fields and saves nothing. The caller says where the save
  is with `status`, and hears a press of save through `onSettingsSave`.

  Not a section band: it has no tone, padding or width of its own, and sits
  in whatever column the page gives it. React's SettingsSection renders the
  same markup.
-->
<script lang="ts">
  import { Button, Card } from "@ui-organized/svelte";
  import {
    blockFocusFallback,
    blockSettingsSectionStyles,
    cx,
    settingsCanSave,
    settingsFocusFallback,
    settingsHasSave,
    settingsInCard,
    settingsResetDisabled,
    settingsSaveDisabled,
    settingsSaving,
    settingsStatusLines,
  } from "@ui-organized/blocks-core";
  import type { SettingsSectionProps } from "../../types.js";

  let {
    title,
    description,
    headingLevel = 2,
    actions,
    variant = "default",
    layout = "side",
    children,
    status = "idle",
    saveLabel,
    onSettingsSave,
    resetLabel,
    onSettingsReset,
    statusMessages,
    form = false,
    footer,
    as = "section",
    class: className,
    ...rest
  }: SettingsSectionProps = $props();

  const titleId = $props.id();
  // Reset disables itself once the caller has put the values back (`idle`),
  // with focus still on it: focus goes to the section's first control.
  let root: HTMLElement | undefined = $state();
  $effect(() => {
    if (root) return blockFocusFallback(root, settingsFocusFallback);
  });
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const saves = $derived(settingsHasSave(variant, saveLabel != null));
  const lines = $derived(settingsStatusLines(status, statusMessages));

  function save() {
    if (settingsCanSave(status)) onSettingsSave?.();
  }
  function submit(event: SubmitEvent) {
    event.preventDefault();
    save();
  }
</script>

{#snippet main()}
  {#if children}
    <div class="block-settings-section__controls">{@render children()}</div>
  {/if}
  {#if saves || footer}
    <div class="block-settings-section__footer">
      <div class="block-settings-section__note">
        {#if footer}
          <div class="block-settings-section__footer-content text-default-body-small">
            {@render footer()}
          </div>
        {/if}
        {#if saves}
          <!-- Both are there from the start and empty until they have a line,
               so the line is announced when it arrives. -->
          <p class="block-settings-section__status text-default-body-small" role="status">{lines.polite}</p>
          <p
            class="block-settings-section__status block-settings-section__status--error text-default-body-small"
            role="alert"
          >{lines.assertive}</p>
        {/if}
      </div>
      {#if saves}
        <div class="block-settings-section__buttons">
          {#if resetLabel != null}
            <Button
              type="button"
              intent="secondary"
              disabled={settingsResetDisabled(status)}
              onclick={() => onSettingsReset?.()}
            >
              {resetLabel}
            </Button>
          {/if}
          <Button
            type={form ? "submit" : "button"}
            disabled={settingsSaveDisabled(status)}
            loading={settingsSaving(status)}
            onclick={form ? undefined : save}
          >
            {saveLabel}
          </Button>
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet content()}
  <div class="block-settings-section__header">
    <div class="block-settings-section__heading">
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-settings-section__title text-strong-heading-small"
      >
        {title}
      </svelte:element>
      {#if description != null}
        <p class="block-settings-section__description text-default-body-medium">{description}</p>
      {/if}
    </div>
    {#if actions}
      <div class="block-settings-section__actions">{@render actions()}</div>
    {/if}
  </div>
  {#if form}
    <form class="block-settings-section__main" novalidate onsubmit={submit}>{@render main()}</form>
  {:else}
    <div class="block-settings-section__main">{@render main()}</div>
  {/if}
{/snippet}

<svelte:element
  this={as}
  bind:this={root}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockSettingsSectionStyles({ variant, layout }), className)}
>
  {#if settingsInCard(variant)}
    <Card padding="none" class="block-settings-section__layout">{@render content()}</Card>
  {:else}
    <div class="block-settings-section__layout">{@render content()}</div>
  {/if}
</svelte:element>
