<!--
  Asks a visitor which cookies a site may set: a strip that doesn't block the
  page, with the switches behind its customize button, or a modal dialog with
  the switches in it.

  Reject and accept are the same Button at the same size, in two equal
  columns, so refusing is never harder than agreeing. A required category's
  switch is on and disabled. The block holds the switches' state, hands every
  choice to `onConsentSave` and then closes itself; it sets no cookie and
  stores nothing, which is the caller's. Closed, it renders nothing. An open
  banner's server markup is the banner itself; the `dialog` variant renders
  once the page has loaded. React's CookieConsent renders the same markup.
-->
<script lang="ts">
  import {
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    Switch,
  } from "@ui-organized/svelte";
  import {
    blockCookieConsentStyles,
    consentAll,
    consentDefaults,
    consentEquals,
    consentToggle,
    cx,
    hasOptionalConsent,
    returnGalleryFocus,
  } from "@ui-organized/blocks-core";
  import type { Consent, ConsentSource, CookieConsentProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    variant = "banner",
    open = $bindable(),
    defaultOpen = true,
    onOpenChange,
    title,
    message,
    categories,
    consent = $bindable(),
    defaultConsent,
    onConsentChange,
    onConsentSave,
    acceptLabel,
    rejectLabel,
    customizeLabel,
    saveLabel,
    preferencesTitle,
    regionLabel = "Cookie consent",
    as = "div",
    class: className,
    ...rest
  }: CookieConsentProps = $props();

  // Whether the notice is open and what was chosen, kept past a change to a
  // spread caller's props.
  const keptOpen = keptValue(() => open, (next) => (open = next));
  const keptConsent = keptValue(() => consent, (next) => (consent = next));

  // What is showing and chosen before either is given or changed: read once,
  // as React's `useState` reads them.
  // svelte-ignore state_referenced_locally
  const initialOpen = defaultOpen;
  // svelte-ignore state_referenced_locally
  const initialConsent = defaultConsent;

  // The banner's preferences dialog: whether it is open, its customize button,
  // and what had focus when it opened (the button, or in Safari, which never
  // focuses a clicked button, whatever had it before).
  let customizing = $state(false);
  let customize: HTMLElement | null = null;
  let focused: Element | null = null;
  let cancelFocus: (() => void) | undefined;
  $effect(() => () => cancelFocus?.());
  // The `dialog` variant waits for the page: a modal dialog can't trap focus
  // or hide the page behind it in server markup, so the server renders none.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });

  const showing = $derived((keptOpen.current ?? initialOpen) && (variant !== "dialog" || mounted));
  const current = $derived(consentDefaults(categories, keptConsent.current ?? initialConsent));
  const optional = $derived(hasOptionalConsent(categories));
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  function change(next: Consent) {
    keptConsent.current = next;
    onConsentChange?.(next);
  }

  function save(source: ConsentSource) {
    const next = source === "save" ? current : consentAll(categories, source === "accept");
    if (!consentEquals(categories, next, current)) change(next);
    onConsentSave?.(next, source);
    cancelFocus?.();
    customizing = false;
    keptOpen.current = false;
    onOpenChange?.(false);
  }

  function openPreferences(button: HTMLElement) {
    cancelFocus?.();
    customize = button;
    focused = button.ownerDocument.activeElement;
    customizing = true;
  }

  // Closed without saving: back to the banner, focus on the customize button.
  function closePreferences() {
    customizing = false;
    const target = customize;
    if (target) cancelFocus = returnGalleryFocus(target, [target, focused]);
  }
</script>

{#snippet list()}
  {#if categories.length > 0}
    <ul class="block-cookie-consent__categories">
      {#each categories as category (category.id)}
        <li class="block-cookie-consent__category">
          <Switch
            label={category.label}
            checked={current[category.id] === true}
            disabled={category.required === true}
            onCheckedChange={(allowed) =>
              change(consentToggle(categories, current, category.id, allowed))}
          />
          {#if category.description != null}
            <p class="block-cookie-consent__category-description text-default-body-small">
              {category.description}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<!-- The same Button twice, in two equal columns. -->
{#snippet choices()}
  <div class="block-cookie-consent__choices">
    <Button intent="primary" onclick={() => save("reject")}>{rejectLabel}</Button>
    <Button intent="primary" onclick={() => save("accept")}>{acceptLabel}</Button>
  </div>
{/snippet}

{#if showing}
  {#if variant === "dialog"}
    <!--
      Controlled and never told to close: Escape and a click outside ask, and
      nothing answers. Only a choice closes it. The setter is empty because
      Dialog writes what was asked for back through its binding.
    -->
    <Dialog bind:open={() => true, () => {}}>
      <DialogContent
        showClose={false}
        class="block-cookie-consent__dialog"
        aria-label={title != null ? undefined : regionLabel}
      >
        <svelte:element
          this={as}
          {...rest}
          class={cx(blockCookieConsentStyles({ variant }), className)}
        >
          <div class="block-cookie-consent__text">
            {#if title != null}
              <DialogTitle class="block-cookie-consent__title">{title}</DialogTitle>
            {/if}
            <DialogDescription class="block-cookie-consent__message">
              {@render message()}
            </DialogDescription>
          </div>
          {@render list()}
          <DialogFooter class="block-cookie-consent__actions">
            {#if optional && saveLabel != null}
              <Button
                intent="tertiary"
                class="block-cookie-consent__more"
                onclick={() => save("save")}
              >
                {saveLabel}
              </Button>
            {/if}
            {@render choices()}
          </DialogFooter>
        </svelte:element>
      </DialogContent>
    </Dialog>
  {:else}
    <svelte:element
      this={as}
      {...rest}
      role="region"
      aria-label={named ? rest["aria-label"] : regionLabel}
      class={cx(blockCookieConsentStyles({ variant }), className)}
    >
      <div class="block-cookie-consent__panel">
        <div class="block-cookie-consent__layout">
          <div class="block-cookie-consent__text">
            {#if title != null}
              <p class="block-cookie-consent__title text-strong-body-large">{title}</p>
            {/if}
            <div class="block-cookie-consent__message text-default-body-medium">
              {@render message()}
            </div>
          </div>
          <div class="block-cookie-consent__actions">
            {#if optional && customizeLabel != null}
              <Button
                intent="tertiary"
                class="block-cookie-consent__more"
                aria-haspopup="dialog"
                onclick={(event) => openPreferences(event.currentTarget)}
              >
                {customizeLabel}
              </Button>
            {/if}
            {@render choices()}
          </div>
        </div>
      </div>
      {#if customizing && optional}
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next) closePreferences();
          }}
        >
          <DialogContent
            class="block-cookie-consent__dialog block-cookie-consent__preferences"
            aria-label={preferencesTitle != null ? undefined : regionLabel}
          >
            {#if preferencesTitle != null}
              <DialogTitle>{preferencesTitle}</DialogTitle>
            {/if}
            {@render list()}
            <DialogFooter class="block-cookie-consent__actions">
              <Button intent="primary" onclick={() => save("save")}>{saveLabel}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      {/if}
    </svelte:element>
  {/if}
{/if}
