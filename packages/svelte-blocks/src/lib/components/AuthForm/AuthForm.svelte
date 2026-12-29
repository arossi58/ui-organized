<!--
  A sign-in, sign-up, forgot-password, reset-password or one-time-code form,
  as one block with a `mode`: a card in the middle of the page, or a form
  beside a media panel.

  The block holds the values and validates them when the form submits: each
  error shows under its field, and focus moves to the first. It hands the
  caller the values only when every field is valid, and signs no one in
  itself: the caller does, and sets `status` as its request goes.

  A password or a code is never written into markup a server renders. React's
  AuthForm renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { Alert, Button, Card, Checkbox, Divider, Meter } from "@ui-organized/svelte";
  import {
    AUTH_LABELS,
    authFields,
    authFocusFallback,
    authInitialValues,
    authLinkedField,
    authShownValues,
    authStrengthLabel,
    authStrengthTone,
    authSubmission,
    blockAuthFormStyles,
    blockFocusFallback,
    blockFocusedIn,
    blockRestoreFocus,
    cx,
    firstInvalidAuthField,
    isAuthSecret,
    validateAuth,
  } from "@ui-organized/blocks-core";
  import BlockField from "../../internal/BlockField.svelte";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import { fieldErrors } from "../../internal/errors.svelte.js";
  import { keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { AuthField, AuthFormProps } from "../../types.js";

  let {
    mode,
    layout = "centered",
    title,
    description,
    logo,
    headingLevel = 1,
    fields: fieldsProp,
    labels,
    values = $bindable(),
    defaultValues,
    onValuesChange,
    errors,
    messages,
    remember,
    fieldLink,
    footerLink,
    providers,
    providersLabel,
    passwordStrength,
    strengthLabel = AUTH_LABELS.strength,
    submitLabel,
    status = "idle",
    errorMessage,
    successMessage,
    onAuthSubmit,
    autoSubmit = true,
    resend,
    onResend,
    terms,
    media,
    mediaPosition = "end",
    fill = false,
    link,
    padding = "none",
    width = "full",
    class: className,
    ...rest
  }: AuthFormProps = $props();

  const titleId = $props.id();
  // The caller disables "Send a new code" while its wait runs, with focus
  // still on it: focus goes to the code's first box.
  let layoutElement: HTMLElement | undefined = $state();
  $effect(() => {
    if (layoutElement) return blockFocusFallback(layoutElement, authFocusFallback);
  });
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const busy = $derived(status === "submitting");
  const split = $derived(layout === "split");

  const fields = $derived(authFields(mode, fieldsProp, labels) as AuthField[]);
  const linked = $derived(fieldLink != null ? authLinkedField(fields) : null);
  const codeField = $derived(fields.find((field) => field.type === "code")?.name ?? null);

  // A password or a code is shown only once mounted: a server's markup, and
  // the first render that hydrates it, hold neither.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });

  // The values the form starts with: read once, as React's `useState` reads
  // them. Whether the caller gave `values` is read once too: only the form's
  // own are forgotten on success.
  // svelte-ignore state_referenced_locally
  const initialValues = authInitialValues(fields, defaultValues);
  // svelte-ignore state_referenced_locally
  const given = values !== undefined;
  // What the reader typed, kept past a change to a spread caller's props.
  const kept = keptValue(() => values, (next) => (values = next));
  // Every field has a value, whatever the caller's record holds.
  const current = $derived(
    kept.current !== undefined
      ? authShownValues(fields, kept.current, mounted)
      : authShownValues(fields, initialValues, true),
  );

  const hasRemember = $derived(mode === "sign-in" && remember != null);
  // svelte-ignore state_referenced_locally
  let remembered = $state(remember?.defaultChecked ?? false);

  // The block's own errors, from its last submit, with the caller's over
  // them; either leaves its field when the reader changes it.
  const problems = fieldErrors(() => errors);

  // The fields the reader has changed: a code that arrives complete from the
  // caller is not the reader finishing it, and submits nothing.
  const touched = new Set<string>();

  function change(name: string, value: string) {
    touched.add(name);
    const next = { ...current, [name]: value };
    kept.current = next;
    onValuesChange?.(next);
    problems.answer(name);
  }

  let form: HTMLFormElement | undefined = $state();
  function focusField(name: string) {
    const cell = [...(form?.querySelectorAll<HTMLElement>("[data-auth-field]") ?? [])].find(
      (el) => el.dataset.authField === name,
    );
    cell?.querySelector<HTMLElement>(".field__control, .pin-input__cell")?.focus();
  }

  // The field that had focus when the form was handed over. Every field is
  // disabled while the caller's request runs, which drops focus on the page,
  // so it gets focus back once the request is done (see below).
  let sentFrom: HTMLElement | null = null;

  /** Validate `now`, and hand it over if nothing is wrong. */
  function send(now: Record<string, string>) {
    if (busy) return;
    const found = validateAuth(fields, now, messages);
    problems.setOwn(found);
    const first = firstInvalidAuthField(fields, found);
    if (first != null) {
      focusField(first);
      return;
    }
    sentFrom = blockFocusedIn(form) as HTMLElement | null;
    onAuthSubmit?.(authSubmission(mode, fields, now, hasRemember ? remembered : undefined));
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    send(current);
  }

  // The box the reader finished is ahead of `current`, so the finished code
  // is passed in. It is sent a microtask later, once the PinInput's machine
  // has finished the event: Ark calls this from inside one of its effects,
  // and a caller that answers with `success` there would take the form away
  // (and the focused box with it) in the middle of Svelte's flush, whose
  // blur flushes again and throws inside Svelte.
  function complete(name: string, value: string) {
    if (!autoSubmit || !touched.has(name)) return;
    const now = { ...current, [name]: value };
    queueMicrotask(() => send(now));
  }

  // When the caller says it worked: focus on the message that says so, and the
  // form's own passwords and codes forgotten. An error keeps what was typed,
  // and once the request is done any other way, focus the disabled fields
  // dropped on the page goes back to the field the form was sent from.
  let result: HTMLDivElement | undefined = $state();
  function forget() {
    const held = kept.current;
    if (!given && held !== undefined) {
      const next = { ...held };
      for (const field of fields) if (isAuthSecret(field)) next[field.name] = "";
      kept.current = next;
    }
    touched.clear();
  }
  let announce = $state(false);
  // svelte-ignore state_referenced_locally
  let lastStatus = status;
  $effect(() => {
    const now = status;
    const was = lastStatus;
    if (was === now) return;
    lastStatus = now;
    announce = now === "success";
    if (now === "success") {
      sentFrom = null;
      untrack(forget);
    } else if (was === "submitting") {
      blockRestoreFocus(sentFrom);
      sentFrom = null;
    }
  });
  // The message takes focus once it is drawn, whichever of the two lands
  // first: the change to `success` or the element bound to `result`.
  $effect(() => {
    if (!announce || result == null) return;
    announce = false;
    result.focus();
  });

  const succeeded = $derived(status === "success" && successMessage != null);
</script>

{#snippet cell(field: AuthField)}
  {@const strength =
    field.type === "password" && field.strength && passwordStrength != null
      ? passwordStrength
      : null}
  <div
    class={cx(
      "block-auth-form__field",
      `block-auth-form__field--${field.type ?? "text"}`,
      field.name === linked && "block-auth-form__field--linked",
    )}
    data-auth-field={field.name}
  >
    <BlockField
      {field}
      value={current[field.name] ?? ""}
      error={problems.shown[field.name]}
      disabled={busy}
      onValueChange={(value) => change(field.name, value)}
      onValueComplete={field.type === "code" ? (value) => complete(field.name, value) : undefined}
    />
    {#if field.name === linked && fieldLink != null}
      <div class="block-auth-form__field-link">
        <BlockLinkButton link={fieldLink} render={link} intent="link" />
      </div>
    {/if}
    {#if strength != null}
      <div class="block-auth-form__strength" data-score={strength.score}>
        <Meter
          value={strength.score}
          max={4}
          size="sm"
          variant={authStrengthTone(strength.score)}
          aria-label={authStrengthLabel(strength, strengthLabel)}
        />
        <!-- The meter's name says the word already. -->
        <p class="block-auth-form__strength-label text-default-body-small" aria-hidden="true">
          {strength.label}
        </p>
      </div>
    {/if}
    {#if mode === "verify" && resend != null && field.name === codeField}
      <div class="block-auth-form__resend">
        <Button
          type="button"
          intent="link"
          disabled={resend.disabled || busy}
          onclick={() => onResend?.()}
        >
          {resend.label}
        </Button>
        {#if resend.note != null}
          <p class="block-auth-form__resend-note text-default-body-small">{resend.note}</p>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}

{#snippet body()}
  <div class="block-auth-form__header">
    {#if logo}
      <div class="block-auth-form__logo">{@render logo()}</div>
    {/if}
    <BlockHeader
      {titleId}
      align={split ? "start" : "center"}
      {title}
      {description}
      {headingLevel}
    />
  </div>
  {#if succeeded}
    <!-- A success is news, said when there is a pause. -->
    <div bind:this={result} class="block-auth-form__result" role="status" tabindex="-1">
      <Alert variant="success">{@render successMessage?.()}</Alert>
    </div>
  {:else}
    <form bind:this={form} class="block-auth-form__form" novalidate onsubmit={submit}>
      {#if status === "error" && errorMessage}
        <div class="block-auth-form__alert">
          <Alert variant="error">{@render errorMessage()}</Alert>
        </div>
      {/if}
      <div class="block-auth-form__fields">
        {#each fields as field (field.name)}
          {@render cell(field)}
        {/each}
      </div>
      {#if hasRemember && remember != null}
        <div class="block-auth-form__remember">
          <Checkbox
            name="remember"
            label={remember.label}
            bind:checked={remembered}
            disabled={busy}
          />
        </div>
      {/if}
      <div class="block-auth-form__submit">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
      </div>
      {#if terms}
        <div class="block-auth-form__terms text-default-body-small">{@render terms()}</div>
      {/if}
    </form>
    {#if providers}
      <div class="block-auth-form__providers">
        <!-- A labelled divider is no separator: its words are read. -->
        {#if providersLabel != null}
          <Divider>{providersLabel}</Divider>
        {:else}
          <Divider />
        {/if}
        <div class="block-auth-form__providers-list">{@render providers()}</div>
      </div>
    {/if}
  {/if}
  {#if footerLink != null}
    <p class="block-auth-form__footer text-default-body-medium">
      {#if footerLink.text != null}<span class="block-auth-form__footer-text"
          >{footerLink.text}</span
        >{/if}<BlockLinkButton link={footerLink.link} render={link} intent="link" />
    </p>
  {/if}
{/snippet}

<Section
  aria-labelledby={named ? undefined : titleId}
  {padding}
  {width}
  {...rest}
  class={cx(blockAuthFormStyles({ layout, mode, mediaPosition, fill }), className)}
>
  <div bind:this={layoutElement} class="block-auth-form__layout">
    <div class="block-auth-form__main">
      {#if split}
        <div class="block-auth-form__panel">{@render body()}</div>
      {:else}
        <Card padding="none" class="block-auth-form__panel">{@render body()}</Card>
      {/if}
    </div>
    {#if split && media}
      <div class="block-auth-form__media">{@render media()}</div>
    {/if}
  </div>
</Section>
