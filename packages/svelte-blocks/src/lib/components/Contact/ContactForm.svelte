<!--
  The form `Contact` and `ContactDialog` share: it holds the values, validates
  them on submit, shows what is wrong under each field, and hands the caller a
  submission only when nothing is.

  Sending is the caller's, and `status` is how it says where that is. React's
  ContactForm renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { Alert, Button, Input, SegmentedControl, Select, TextArea } from "@ui-organized/svelte";
  import {
    contactFields,
    contactFirstInvalid,
    contactInitialValues,
    contactSubmission,
    cx,
    mergeContactErrors,
    resolveContactTopic,
    validateContact,
  } from "@ui-organized/blocks-core";
  import type { ContactField, ContactFormProps } from "../../types.js";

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

  /** The caller's errors as a value, so a new object with the same errors is not news. */
  const errorsKey = (given: Record<string, string> | undefined) =>
    JSON.stringify(Object.entries(given ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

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
  const chosen = $derived(resolveContactTopic(topics, topic !== undefined ? topic : initialTopic));
  const options = $derived(topics?.options ?? []);

  // The block's own errors, from its last submit, and which of the caller's
  // the reader has since answered by changing the field.
  let ownErrors = $state<Record<string, string>>({});
  const callerKey = $derived(errorsKey(errors));
  // svelte-ignore state_referenced_locally
  let dismissed = $state<{ key: string; names: string[] }>({ key: callerKey, names: [] });
  const shown = $derived(
    mergeContactErrors(ownErrors, errors, dismissed.key === callerKey ? dismissed.names : []),
  );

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
    if (name in ownErrors) {
      const { [name]: _cleared, ...others } = ownErrors;
      ownErrors = others;
    }
    const names = dismissed.key === callerKey ? dismissed.names : [];
    if (!(names.includes(name) && dismissed.key === callerKey)) {
      dismissed = { key: callerKey, names: [...names, name] };
    }
  }

  function chooseTopic(next: string) {
    if (next === chosen) return;
    topic = next;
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
    ownErrors = found;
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
    ownErrors = {};
    if (!givenTopic) topic = undefined;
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
  <!--
    Each control's value is bound to the form's own, through a getter and a
    setter: a library field that is only handed its value keeps what was typed
    into it, so a reset would never reach it.
  -->
  <div class="block-contact__fields">
    {#each fields as field (field.name)}
      <div
        class={cx(
          "block-contact__field",
          `block-contact__field--${field.width === "half" ? "half" : "full"}`,
        )}
        data-contact-field={field.name}
      >
        {#if field.type === "select"}
          <Select
            label={field.label}
            helperText={field.description}
            error={shown[field.name]}
            required={field.required}
            name={field.name}
            placeholder={field.placeholder}
            disabled={busy}
            options={field.options ?? []}
            bind:value={() => valueOf(field), (value) => change(field.name, value)}
          />
        {:else if field.type === "textarea"}
          <TextArea
            label={field.label}
            helperText={field.description}
            error={shown[field.name]}
            required={field.required}
            name={field.name}
            placeholder={field.placeholder}
            disabled={busy}
            resize="vertical"
            autocomplete={field.autoComplete as never}
            bind:value={() => valueOf(field), (value) => change(field.name, String(value ?? ""))}
          />
        {:else}
          <Input
            label={field.label}
            helperText={field.description}
            error={shown[field.name]}
            required={field.required}
            name={field.name}
            placeholder={field.placeholder}
            disabled={busy}
            type={field.type ?? "text"}
            autocomplete={field.autoComplete as never}
            bind:value={() => valueOf(field), (value) => change(field.name, String(value ?? ""))}
          />
        {/if}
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
