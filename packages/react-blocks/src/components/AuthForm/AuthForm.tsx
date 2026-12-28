import { forwardRef, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Card, Checkbox, Divider, Meter, SectionHeader } from "@ui-organized/react";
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
  blockFocusedIn,
  blockRestoreFocus,
  cx,
  firstInvalidAuthField,
  isAuthSecret,
  validateAuth,
} from "@ui-organized/blocks-core";
import { useFieldErrors } from "../../internal/errors.js";
import { blockField } from "../../internal/field.js";
import { useFocusFallback } from "../../internal/focus.js";
import { useHostRef } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { AuthField, AuthFormProps } from "./AuthForm.types.js";

/**
 * A sign-in, sign-up, forgot-password, reset-password or one-time-code form,
 * as one block with a `mode`: a card in the middle of the page, or a form
 * beside a media panel.
 *
 * The block holds the values and validates them when the form submits: each
 * error shows under its field, and focus moves to the first. It hands the
 * caller the values only when every field is valid, and signs no one in
 * itself: the caller does, and sets `status` as its request goes.
 *
 * A password or a code is never written into markup a server renders.
 */
export const AuthForm = forwardRef<HTMLElement, AuthFormProps>(function AuthForm(
  {
    mode,
    layout = "centered",
    title,
    description,
    logo,
    headingLevel = 1,
    fields: fieldsProp,
    labels,
    values,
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
    terms,
    media,
    mediaPosition = "end",
    fill = false,
    renderLink,
    padding = "none",
    width = "full",
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const busy = status === "submitting";
  const root = useRef<HTMLElement | null>(null);
  const setRoot = useHostRef(root, ref);
  // The caller disables "Send a new code" while its wait runs, with focus
  // still on it: focus goes to the code's first box.
  useFocusFallback(root, authFocusFallback);
  const split = layout === "split";

  const fields = authFields(mode, fieldsProp, labels) as AuthField[];
  const linked = fieldLink != null ? authLinkedField(fields) : null;
  const codeField = fields.find((field) => field.type === "code")?.name ?? null;

  // A password or a code is shown only once mounted: a server's markup, and
  // the first render that hydrates it, hold neither.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [ownValues, setOwnValues] = useState(() => authInitialValues(fields, defaultValues));
  // Every field has a value, whatever the caller's record holds.
  const current =
    values !== undefined
      ? authShownValues(fields, values, mounted)
      : authShownValues(fields, ownValues, true);

  const hasRemember = mode === "sign-in" && remember != null;
  const [remembered, setRemembered] = useState(remember?.defaultChecked ?? false);

  const { shown, setOwn: setOwnErrors, answer } = useFieldErrors(errors);

  // The fields the reader has changed: a code that arrives complete from the
  // caller is not the reader finishing it, and submits nothing.
  const touched = useRef(new Set<string>());

  const change = (name: string, value: string) => {
    touched.current.add(name);
    const next = { ...current, [name]: value };
    if (values === undefined) setOwnValues(next);
    onValuesChange?.(next);
    answer(name);
  };

  const form = useRef<HTMLFormElement>(null);
  const focusField = (name: string) => {
    const cell = [...(form.current?.querySelectorAll<HTMLElement>("[data-auth-field]") ?? [])].find(
      (el) => el.dataset.authField === name,
    );
    cell?.querySelector<HTMLElement>(".field__control, .pin-input__cell")?.focus();
  };

  // The field that had focus when the form was handed over. Every field is
  // disabled while the caller's request runs, which drops focus on the page,
  // so it gets focus back once the request is done (see below).
  const sentFrom = useRef<HTMLElement | null>(null);

  /** Validate `now`, and hand it over if nothing is wrong. */
  const send = (now: Record<string, string>) => {
    if (busy) return;
    const found = validateAuth(fields, now, messages);
    setOwnErrors(found);
    const first = firstInvalidAuthField(fields, found);
    if (first != null) {
      focusField(first);
      return;
    }
    sentFrom.current = blockFocusedIn(form.current) as HTMLElement | null;
    onAuthSubmit?.(authSubmission(mode, fields, now, hasRemember ? remembered : undefined));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(current);
  };

  // When the caller says it worked: focus on the message that says so, and the
  // form's own passwords and codes forgotten. An error keeps what was typed,
  // and once the request is done any other way focus goes back to the field
  // the form was sent from, if it is still on the page.
  const result = useRef<HTMLDivElement>(null);
  const forget = useRef(() => {});
  forget.current = () => {
    setOwnValues((held) => {
      const next = { ...held };
      for (const field of fields) if (isAuthSecret(field)) next[field.name] = "";
      return next;
    });
    touched.current.clear();
  };
  const lastStatus = useRef(status);
  useEffect(() => {
    const was = lastStatus.current;
    if (was === status) return;
    lastStatus.current = status;
    if (status === "success") {
      sentFrom.current = null;
      forget.current();
      result.current?.focus();
      return;
    }
    if (was !== "submitting") return;
    blockRestoreFocus(sentFrom.current);
    sentFrom.current = null;
  }, [status]);

  const succeeded = status === "success" && successMessage != null;

  const cell = (field: AuthField) => {
    const strength =
      field.type === "password" && field.strength && passwordStrength != null
        ? passwordStrength
        : null;
    return (
      <div
        key={field.name}
        className={cx(
          "block-auth-form__field",
          `block-auth-form__field--${field.type ?? "text"}`,
          field.name === linked && "block-auth-form__field--linked",
        )}
        data-auth-field={field.name}
      >
        {blockField(field, {
          value: current[field.name] ?? "",
          error: shown[field.name],
          disabled: busy,
          onValueChange: (value) => change(field.name, value),
          onValueComplete:
            field.type === "code"
              ? (value) => {
                  // The state behind `current` has not caught up with the last
                  // box yet, so the finished code is passed in.
                  if (autoSubmit && touched.current.has(field.name)) {
                    send({ ...current, [field.name]: value });
                  }
                }
              : undefined,
        })}
        {field.name === linked && fieldLink != null && (
          <div className="block-auth-form__field-link">
            {blockLink(fieldLink, renderLink, { intent: "link" })}
          </div>
        )}
        {strength != null && (
          <div className="block-auth-form__strength" data-score={strength.score}>
            <Meter
              value={strength.score}
              max={4}
              size="sm"
              variant={authStrengthTone(strength.score)}
              aria-label={authStrengthLabel(strength, strengthLabel)}
            />
            {/* The meter's name says the word already. */}
            <p
              className="block-auth-form__strength-label text-default-body-small"
              aria-hidden="true"
            >
              {strength.label}
            </p>
          </div>
        )}
        {mode === "verify" && resend != null && field.name === codeField && (
          <div className="block-auth-form__resend">
            <Button
              type="button"
              intent="link"
              disabled={resend.disabled || busy}
              onClick={() => resend.onResend()}
            >
              {resend.label}
            </Button>
            {resend.note != null && (
              <p className="block-auth-form__resend-note text-default-body-small">{resend.note}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  const header = (
    <div className="block-auth-form__header">
      {logo != null && <div className="block-auth-form__logo">{logo}</div>}
      <SectionHeader
        size="lg"
        align={split ? "start" : "center"}
        title={<span id={titleId}>{title}</span>}
        description={description}
        headingLevel={headingLevel}
      />
    </div>
  );

  const body = (
    <>
      {header}
      {succeeded ? (
        // A success is news, said when there is a pause.
        <div ref={result} className="block-auth-form__result" role="status" tabIndex={-1}>
          <Alert variant="success">{successMessage}</Alert>
        </div>
      ) : (
        <>
          <form ref={form} className="block-auth-form__form" noValidate onSubmit={submit}>
            {status === "error" && errorMessage != null && (
              <div className="block-auth-form__alert">
                <Alert variant="error">{errorMessage}</Alert>
              </div>
            )}
            <div className="block-auth-form__fields">{fields.map(cell)}</div>
            {hasRemember && remember != null && (
              <div className="block-auth-form__remember">
                <Checkbox
                  name="remember"
                  label={remember.label}
                  checked={remembered}
                  onCheckedChange={setRemembered}
                  disabled={busy}
                />
              </div>
            )}
            <div className="block-auth-form__submit">
              <Button type="submit" loading={busy}>
                {submitLabel}
              </Button>
            </div>
            {terms != null && (
              <div className="block-auth-form__terms text-default-body-small">{terms}</div>
            )}
          </form>
          {providers != null && (
            <div className="block-auth-form__providers">
              <Divider>{providersLabel}</Divider>
              <div className="block-auth-form__providers-list">{providers}</div>
            </div>
          )}
        </>
      )}
      {footerLink != null && (
        <p className="block-auth-form__footer text-default-body-medium">
          {footerLink.text != null && (
            <span className="block-auth-form__footer-text">{footerLink.text}</span>
          )}
          {blockLink(footerLink.link, renderLink, { intent: "link" })}
        </p>
      )}
    </>
  );

  return (
    <Section
      ref={setRoot}
      aria-labelledby={named ? undefined : titleId}
      padding={padding}
      width={width}
      {...props}
      className={cx(blockAuthFormStyles({ layout, mode, mediaPosition, fill }), className)}
    >
      <div className="block-auth-form__layout">
        <div className="block-auth-form__main">
          {split ? (
            <div className="block-auth-form__panel">{body}</div>
          ) : (
            <Card padding="none" className="block-auth-form__panel">
              {body}
            </Card>
          )}
        </div>
        {split && media != null && <div className="block-auth-form__media">{media}</div>}
      </div>
    </Section>
  );
});
