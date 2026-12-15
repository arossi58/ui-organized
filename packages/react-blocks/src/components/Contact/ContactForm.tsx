import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, SegmentedControl } from "@ui-organized/react";
import {
  contactFields,
  contactFirstInvalid,
  contactInitialValues,
  contactSubmission,
  cx,
  resolveContactTopic,
  validateContact,
} from "@ui-organized/blocks-core";
import { useFieldErrors } from "../../internal/errors.js";
import { blockField } from "../../internal/field.js";
import type { ContactField, ContactFormProps } from "./Contact.types.js";

interface FormProps extends ContactFormProps {
  submitLabel?: ReactNode;
}

/**
 * The form `Contact` and `ContactDialog` share: it holds the values, validates
 * them on submit, shows what is wrong under each field, and hands the caller a
 * submission only when nothing is.
 *
 * Sending is the caller's, and `status` is how it says where that is.
 */
export function ContactForm({
  fields: allFields,
  topics,
  topic,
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
}: FormProps) {
  const fields = contactFields(allFields, topics);
  const busy = status === "submitting";

  const [values, setValues] = useState(() => contactInitialValues(fields, topics));
  const valueOf = (field: ContactField) => values[field.name] ?? field.defaultValue ?? "";

  const [ownTopic, setOwnTopic] = useState(defaultTopic);
  const chosen = resolveContactTopic(topics, topic !== undefined ? topic : ownTopic);
  const options = topics?.options ?? [];

  // The block's own errors, from its last submit, with the caller's over them.
  const { shown, setOwn: setOwnErrors, answer } = useFieldErrors(errors);

  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const trap = useRef<HTMLInputElement>(null);

  // Counted from mount, and only once mounted: a server render has no clock
  // the browser would agree with.
  const mountedAt = useRef<number | null>(null);
  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  const change = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    answer(name);
  };

  const chooseTopic = (next: string) => {
    if (next === chosen) return;
    if (topic === undefined) setOwnTopic(next);
    onTopicChange?.(next);
  };

  const focusField = (name: string) => {
    const cell = [...(form.current?.querySelectorAll<HTMLElement>("[data-contact-field]") ?? [])]
      .filter((el) => el.dataset.contactField === name)
      .at(0);
    cell?.querySelector<HTMLElement>(".field__control, .select-field__trigger")?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const current = Object.fromEntries(fields.map((field) => [field.name, valueOf(field)]));
    const found = validateContact(fields, current, messages);
    setOwnErrors(found);
    const first = contactFirstInvalid(fields, found);
    if (first != null) {
      focusField(first);
      return;
    }
    onContactSubmit?.(
      contactSubmission(fields, topics, current, chosen, {
        trapped: honeypot != null && (trap.current?.value ?? "") !== "",
        elapsedMs: mountedAt.current == null ? 0 : Date.now() - mountedAt.current,
      }),
    );
  };

  // When the caller says it was sent: back to the values the form began with,
  // and focus on the message that says so. An error keeps what was typed.
  const reset = useRef(() => {});
  reset.current = () => {
    setValues(contactInitialValues(fields, topics));
    setOwnErrors({});
    setOwnTopic(defaultTopic);
    if (trap.current) trap.current.value = "";
  };
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    if (status !== "success") return;
    reset.current();
    alert.current?.focus();
  }, [status]);

  const message =
    status === "success"
      ? { variant: "success" as const, title: successTitle, body: successMessage }
      : status === "error"
        ? { variant: "error" as const, title: errorTitle, body: errorMessage }
        : null;

  const control = (field: ContactField) =>
    blockField(field, {
      value: valueOf(field),
      error: shown[field.name],
      disabled: busy,
      onValueChange: (value) => change(field.name, value),
    });

  return (
    <form ref={form} className="block-contact__form" noValidate onSubmit={submit}>
      {message != null && (message.title != null || message.body != null) && (
        <div
          ref={alert}
          className="block-contact__alert"
          // A success is news, said when there is a pause; the Alert inside an
          // error says its own, at once.
          role={message.variant === "success" ? "status" : undefined}
          tabIndex={-1}
        >
          {/* Alert types its title as a string, and renders whatever it is given. */}
          <Alert variant={message.variant} title={message.title as string | undefined}>
            {message.body}
          </Alert>
        </div>
      )}
      {topics != null && options.length > 0 && (
        <div className="block-contact__topics">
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
      )}
      <div className="block-contact__fields">
        {fields.map((field) => (
          <div
            key={field.name}
            className={cx(
              "block-contact__field",
              `block-contact__field--${field.width === "half" ? "half" : "full"}`,
            )}
            data-contact-field={field.name}
          >
            {control(field)}
          </div>
        ))}
      </div>
      {honeypot != null && (
        <div className="block-contact__trap" aria-hidden="true">
          <input
            ref={trap}
            type="text"
            name={honeypot}
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>
      )}
      {captcha != null && <div className="block-contact__captcha">{captcha}</div>}
      <div className="block-contact__submit">
        <Button type="submit" loading={busy}>
          {submitLabel}
        </Button>
      </div>
      {note != null && <div className="block-contact__note text-default-body-small">{note}</div>}
    </form>
  );
}
