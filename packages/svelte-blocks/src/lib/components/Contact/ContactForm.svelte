<!--
  The form `Contact` and `ContactDialog` share: it holds the values, validates
  them on submit, shows what is wrong under each field, and hands the caller a
  submission only when nothing is.

  Sending is the caller's, and `status` is how it says where that is. React's
  ContactForm renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { Alert, Button, SegmentedControl } from "@ui-organized/svelte";
  import {
    contactFields,
    contactFirstInvalid,
    contactInitialValues,
    contactSubmission,
    cx,
    resolveContactTopic,
    validateContact,
  } from "@ui-organized/blocks-core";
  import BlockField from "../../internal/BlockField.svelte";
  import { fieldErrors } from "../../internal/errors.svelte.js";
  import type { ContactField, ContactFormProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    fields: allFields,
    topics,
    topic = $bindable(),
    defaultTopic,
    onTopicChange,
    status = "idle",
    successTitle,
    successMessage,
    errorTitle,
    errorMessage,
    onContactSubmit,
    errors,
    messages,
    honeypot,
    captcha,
    note,
    submitLabel,
  }: ContactFormProps & { submitLabel?: string } = $props();

  // The topic picked, kept past a change to a spread caller's props.
  const kept = keptValue(() => topic, (next) => (topic = next));

  const fields = $derived(contactFields(allFields, topics));
  const busy = $derived(status === "submitting");

  // svelte-ignore state_referenced_locally
  let values = $state(contactInitialValues(fields, topics));
  const valueOf = (field: ContactField) => values[field.name] ?? field.defaultValue ?? "";

  // The topic chosen before any is given or picked: read once, as React's
  // `useState` reads it. A topic the caller gave is the caller's to reset.
  // svelte-ignore state_referenced_locally
  const initialTopic = defaultTopic;
  // svelte-ignore state_referenced_locally
  const givenTopic = topic !== undefined;
  const chosen = $derived(
    resolveContactTopic(topics, kept.current !== undefined ? kept.current : initialTopic),
  );
  const options = $derived(topics?.options ?? []);

  // The block's own errors, from its last submit, with the caller's over
  // them; either leaves its field when the reader changes it.
  const problems = fieldErrors(() => errors);

  let form: HTMLFormElement | undefined = $state();
  let alert: HTMLDivElement | undefined = $state();
  let trap: HTMLInputElement | undefined = $state();

  // Counted from mount, and only once mounted: a server render has no clock
  // the browser would agree with.
  let mountedAt: number | null = null;
  $effect(() => {
    mountedAt = Date.now();
  });

  function change(name: string, value: string) {
    values = { ...values, [name]: value };
    problems.answer(name);
  }

  function chooseTopic(next: string) {
    if (next === chosen) return;
    kept.current = next;
    onTopicChange?.(next);
  }

  function focusField(name: string) {
    const cell = [...(form?.querySelectorAll<HTMLElement>("[data-contact-field]") ?? [])]
      .filter((el) => el.dataset.contactField === name)
      .at(0);
    cell?.querySelector<HTMLElement>(".field__control, .select-field__trigger")?.focus();
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const current = Object.fromEntries(fields.map((field) => [field.name, valueOf(field)]));
    const found = validateContact(fields, current, messages);
    problems.setOwn(found);
    const first = contactFirstInvalid(fields, found);
    if (first != null) {
      focusField(first);
      return;
    }
    onContactSubmit?.(
      contactSubmission(fields, topics, current, chosen, {
        trapped: honeypot != null && (trap?.value ?? "") !== "",
        elapsedMs: mountedAt == null ? 0 : Date.now() - mountedAt,
      }),
    );
  }

  // When the caller says it was sent: back to the values the form began with,
  // and focus on the message that says so. An error keeps what was typed.
  function reset() {
    values = contactInitialValues(fields, topics);
    problems.setOwn({});
    if (!givenTopic) kept.current = undefined;
    if (trap) trap.value = "";
  }
  // svelte-ignore state_referenced_locally
  let lastStatus = status;
  $effect(() => {
    const now = status;
    if (lastStatus === now) return;
    lastStatus = now;
    if (now !== "success") return;
    untrack(() => {
      reset();
      alert?.focus();
    });
  });

  const message = $derived(
    status === "success"
      ? { variant: "success" as const, title: successTitle, body: successMessage }
      : status === "error"
        ? { variant: "error" as const, title: errorTitle, body: errorMessage }
        : null,
  );
</script>

<form bind:this={form} class="block-contact__form" novalidate onsubmit={submit}>
  {#if message != null && (message.title != null || message.body != null)}
    <!-- A success is news, said when there is a pause; the Alert inside an
         error says its own, at once. -->
    <div
      bind:this={alert}
      class="block-contact__alert"
      role={message.variant === "success" ? "status" : undefined}
      tabindex="-1"
    >
      <Alert variant={message.variant} title={message.title}>
        {@render message.body?.()}
      </Alert>
    </div>
  {/if}
  {#if topics != null && options.length > 0}
    <div class="block-contact__topics">
      <SegmentedControl
        aria-label={topics.label}
        disabled={busy}
        items={options.map((option, index) => ({ value: String(index), label: option.label }))}
        value={String(options.findIndex((option) => option.value === chosen))}
        onValueChange={(next) => {
          const option = options[Number(next)];
          if (option) chooseTopic(option.value);
        }}
      />
    </div>
  {/if}
  <div class="block-contact__fields">
    {#each fields as field (field.name)}
      <div
        class={cx(
          "block-contact__field",
          `block-contact__field--${field.width === "half" ? "half" : "full"}`,
        )}
        data-contact-field={field.name}
      >
        <BlockField
          {field}
          value={valueOf(field)}
          error={problems.shown[field.name]}
          disabled={busy}
          onValueChange={(value) => change(field.name, value)}
        />
      </div>
    {/each}
  </div>
  {#if honeypot != null}
    <div class="block-contact__trap" aria-hidden="true">
      <input
        bind:this={trap}
        type="text"
        name={honeypot}
        tabindex="-1"
        autocomplete="off"
        value=""
      />
    </div>
  {/if}
  {#if captcha}
    <div class="block-contact__captcha">{@render captcha()}</div>
  {/if}
  <div class="block-contact__submit">
    <Button type="submit" loading={busy}>{submitLabel}</Button>
  </div>
  {#if note}
    <div class="block-contact__note text-default-body-small">{@render note()}</div>
  {/if}
</form>
