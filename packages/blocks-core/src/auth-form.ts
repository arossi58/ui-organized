/**
 * AuthForm: signing in, signing up, asking for a reset link, setting a new
 * password and entering a one-time code, as one block with a `mode`.
 *
 * The recipe for the block's root and the form's pure logic, shared by every
 * adapter, so a mode has the same fields, a field is valid, and a submission
 * is shaped, the same way in all four frameworks. It is built on Contact's: an
 * email is checked by `isContactEmail`, and the caller's errors merge through
 * `mergeContactErrors`. The markup each adapter renders is written out at the
 * top of `styles/auth-form.css`.
 *
 * The block holds no session and calls nothing: `onAuthSubmit` hands the
 * caller the values, and the caller sets `status` as its request goes. It
 * never scores a password either: the strength it draws is the caller's.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthSubmission,
  BlockPasswordStrengthData,
} from "./app.js";
import { CONTACT_MESSAGES, isContactEmail } from "./contact.js";
import { blockFirstFocusable, type BlockFocusElement } from "./focus.js";
import type { BlockMediaPosition } from "./layout.js";
import { blockCountLabel } from "./shared.js";

/**
 * An AuthForm's root, on top of the section classes: a card in the middle or a
 * form beside a media panel, which form it is, which side the media is on, and
 * whether it fills the window's height.
 */
export const blockAuthFormStyles = cva("block-auth-form", {
  variants: {
    layout: {
      centered: "block-auth-form--centered",
      split: "block-auth-form--split",
    } satisfies Record<BlockAuthLayout, string>,
    mode: {
      "sign-in": "block-auth-form--sign-in",
      "sign-up": "block-auth-form--sign-up",
      "forgot-password": "block-auth-form--forgot-password",
      "reset-password": "block-auth-form--reset-password",
      verify: "block-auth-form--verify",
    } satisfies Record<BlockAuthMode, string>,
    mediaPosition: {
      start: "block-auth-form--media-start",
      end: "block-auth-form--media-end",
    } satisfies Record<Exclude<BlockMediaPosition, "top">, string>,
    fill: {
      true: "block-auth-form--fill",
      false: "",
    },
  },
  defaultVariants: { layout: "centered", mediaPosition: "end", fill: false },
});

export type BlockAuthFormVariants = VariantProps<typeof blockAuthFormStyles>;

/** The validation messages an AuthForm shows when the caller gives none. */
export const AUTH_MESSAGES: Required<BlockAuthMessagesData> = {
  ...CONTACT_MESSAGES,
  minLength: "Use {count} or more characters.",
  mismatch: "The passwords do not match.",
  code: "Enter the whole code.",
};

/** The English defaults of an AuthForm's screen-reader strings. */
export const AUTH_LABELS = {
  /** The strength meter's name. `{label}` is the caller's word for the strength, such as "Fair". */
  strength: "Password strength: {label}",
} as const;

/** How many boxes a `code` field has when it doesn't say. */
export const AUTH_CODE_LENGTH = 6;

/**
 * The name of the field that repeats a password. It must hold what the form's
 * first other `password` field holds.
 */
export const AUTH_CONFIRM_FIELD = "confirm";

/** What the logic reads of a field. */
export type AuthFieldShape = Pick<
  BlockAuthFieldData,
  "name" | "type" | "required" | "length" | "defaultValue" | "minLength" | "matches"
>;

/**
 * The fields a mode has when the caller gives none, each required and carrying
 * its autofill token. They have no labels of their own: `labels`, by field
 * name, supplies them, and a name it lacks is left with an empty label.
 *
 *  - `sign-in`: `email`, `password`
 *  - `sign-up`: `name`, `email`, `password` (with `strength`)
 *  - `forgot-password`: `email`
 *  - `reset-password`: `password`, `confirm`
 *  - `verify`: `code`
 */
export function authDefaultFields(
  mode: BlockAuthMode,
  labels?: Readonly<Record<string, string | undefined>> | null,
): BlockAuthFieldData[] {
  const field = (
    name: string,
    rest: Omit<BlockAuthFieldData, "name" | "label" | "required">,
  ): BlockAuthFieldData => ({ name, label: labels?.[name] ?? "", required: true, ...rest });
  switch (mode) {
    case "sign-in":
      return [
        field("email", { type: "email", autoComplete: "username" }),
        field("password", { type: "password", autoComplete: "current-password" }),
      ];
    case "sign-up":
      return [
        field("name", { type: "text", autoComplete: "name" }),
        field("email", { type: "email", autoComplete: "email" }),
        field("password", { type: "password", autoComplete: "new-password", strength: true }),
      ];
    case "forgot-password":
      return [field("email", { type: "email", autoComplete: "email" })];
    case "reset-password":
      return [
        field("password", { type: "password", autoComplete: "new-password" }),
        field(AUTH_CONFIRM_FIELD, {
          type: "password",
          autoComplete: "new-password",
          matches: "password",
        }),
      ];
    case "verify":
      return [
        field("code", { type: "code", autoComplete: "one-time-code", length: AUTH_CODE_LENGTH }),
      ];
  }
}

/**
 * The fields a form draws and submits: the caller's, or the mode's own when
 * there are none, less any that repeats an earlier name. A label in `labels`
 * replaces the field's own.
 */
export function authFields<F extends Pick<BlockAuthFieldData, "name" | "label">>(
  mode: BlockAuthMode,
  fields?: readonly F[] | null,
  labels?: Readonly<Record<string, string | undefined>> | null,
): (F | BlockAuthFieldData)[] {
  const source: readonly (F | BlockAuthFieldData)[] = fields ?? authDefaultFields(mode, labels);
  const taken = new Set<string>();
  const out: (F | BlockAuthFieldData)[] = [];
  for (const field of source) {
    if (taken.has(field.name)) continue;
    taken.add(field.name);
    const label = labels?.[field.name];
    out.push(label != null && label !== field.label ? { ...field, label } : field);
  }
  return out;
}

/**
 * Whether a field holds a secret, a password or a one-time code: one whose
 * value is never a default, never trimmed, and never in markup a server
 * renders.
 */
export function isAuthSecret(field: Pick<BlockAuthFieldData, "type">): boolean {
  return field.type === "password" || field.type === "code";
}

/** How many boxes a `code` field has: its `length` when that is a whole number above 0, else 6. */
export function authCodeLength(field: Pick<BlockAuthFieldData, "length">): number {
  const length = field.length;
  return length != null && Number.isInteger(length) && length > 0 ? length : AUTH_CODE_LENGTH;
}

/**
 * The values a form starts with: each field's `defaultValue` or an empty
 * string, then `defaults` over them for the names the form has. A password or
 * a code always starts empty, whatever either says.
 */
export function authInitialValues(
  fields: readonly AuthFieldShape[],
  defaults?: Readonly<Record<string, string | undefined>> | null,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    values[field.name] = isAuthSecret(field)
      ? ""
      : (defaults?.[field.name] ?? field.defaultValue ?? "");
  }
  return values;
}

/**
 * The values a form shows: `values` for the names the form has, an empty
 * string for the rest. Before the form has mounted (`mounted` false, as on a
 * server) a password or a code is empty whatever `values` holds, so no secret
 * is written into markup.
 */
export function authShownValues(
  fields: readonly AuthFieldShape[],
  values: Readonly<Record<string, string | undefined>> | null | undefined,
  mounted: boolean,
): Record<string, string> {
  const shown: Record<string, string> = {};
  for (const field of fields) {
    shown[field.name] = !mounted && isAuthSecret(field) ? "" : (values?.[field.name] ?? "");
  }
  return shown;
}

/**
 * The name of the field the confirm field must match: the first `password`
 * field that is not the confirm field itself, or `null` when the form has no
 * field named `confirm` or no other password.
 */
export function authConfirmTarget(fields: readonly AuthFieldShape[]): string | null {
  if (!fields.some((field) => field.name === AUTH_CONFIRM_FIELD)) return null;
  return (
    fields.find((field) => field.type === "password" && field.name !== AUTH_CONFIRM_FIELD)?.name ??
    null
  );
}

/**
 * The name of the field an AuthForm's `fieldLink` sits beside ("Forgot
 * password?"): its first `password` field, or `null` without one.
 */
export function authLinkedField(
  fields: readonly Pick<BlockAuthFieldData, "name" | "type">[],
): string | null {
  return fields.find((field) => field.type === "password")?.name ?? null;
}

/**
 * Each invalid field's message, by name; an empty object when the form may
 * submit. In order, a field fails on the first of these it meets:
 *
 *  - `required` and empty. Text and email are trimmed first; a password or a
 *    code is taken as typed.
 *  - an `email` that isn't an address's shape;
 *  - a `code` with fewer characters than its boxes;
 *  - fewer characters than its `minLength`;
 *  - differing from the field its `matches` names; or, without `matches`, the
 *    field named `confirm` differing from the password it repeats
 *    (`authConfirmTarget`).
 *
 * There are no password rules beyond those: what makes a password strong
 * enough is the caller's to say, through `errors` and `passwordStrength`.
 */
export function validateAuth(
  fields: readonly AuthFieldShape[],
  values: Readonly<Record<string, string | undefined>>,
  messages?: BlockAuthMessagesData | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const say = (key: keyof BlockAuthMessagesData) => messages?.[key] ?? AUTH_MESSAGES[key];
  const target = authConfirmTarget(fields);
  // The field's own `matches`, or the fallback for a field named `confirm`.
  const matchTarget = (field: AuthFieldShape) =>
    field.matches ?? (field.name === AUTH_CONFIRM_FIELD ? target : null);
  for (const field of fields) {
    const raw = values[field.name] ?? "";
    const value = isAuthSecret(field) ? raw : raw.trim();
    if (value === "") {
      if (field.required) errors[field.name] = say("required");
    } else if (field.type === "email" && !isContactEmail(value)) {
      errors[field.name] = say("email");
    } else if (field.type === "code" && value.length < authCodeLength(field)) {
      errors[field.name] = say("code");
    } else if (field.minLength != null && value.length < field.minLength) {
      errors[field.name] = blockCountLabel(say("minLength"), field.minLength);
    } else if (matchTarget(field) != null && value !== (values[matchTarget(field)!] ?? "")) {
      errors[field.name] = say("mismatch");
    }
  }
  return errors;
}

/** The first field, in the form's order, that has an error: the one focus moves to. */
export function firstInvalidAuthField(
  fields: readonly Pick<BlockAuthFieldData, "name">[],
  errors: Readonly<Record<string, string>>,
): string | null {
  return fields.find((field) => errors[field.name])?.name ?? null;
}

/**
 * What a form hands its caller: its mode, and each field's value by name. Text
 * and email are trimmed; a password or a code is handed over exactly as typed,
 * since a space may be part of one. `remember` is there only when the form has
 * the box.
 */
export function authSubmission(
  mode: BlockAuthMode,
  fields: readonly AuthFieldShape[],
  values: Readonly<Record<string, string | undefined>>,
  remember?: boolean | null,
): BlockAuthSubmission {
  const out: Record<string, string> = {};
  for (const field of fields) {
    const raw = values[field.name] ?? "";
    out[field.name] = isAuthSecret(field) ? raw : raw.trim();
  }
  return remember == null ? { mode, values: out } : { mode, values: out, remember };
}

/** Whether a code field's value fills every box, which is when an AuthForm with `autoSubmit` submits. */
export function isAuthCodeComplete(
  field: Pick<BlockAuthFieldData, "length">,
  value: string | null | undefined,
): boolean {
  return (value ?? "").length >= authCodeLength(field);
}

/** The colour a strength meter is drawn in, as the libraries' Meter names it. */
export type AuthStrengthTone = "default" | "error" | "warning" | "success";

/**
 * A strength's colour: none at 0, the error colour at 1, the warning colour at
 * 2, the success colour from 3. Never the only signal: the caller's word for
 * the strength is drawn beside the meter and read with it.
 */
export function authStrengthTone(score: BlockPasswordStrengthData["score"]): AuthStrengthTone {
  if (score >= 3) return "success";
  if (score === 2) return "warning";
  if (score === 1) return "error";
  return "default";
}

/** The strength meter's accessible name: the template with the strength's own word in it. */
export function authStrengthLabel(
  strength: Pick<BlockPasswordStrengthData, "label">,
  template: string = AUTH_LABELS.strength,
): string {
  return template.split("{label}").join(strength.label);
}

/**
 * Where focus goes when the code's resend button is disabled under it
 * (`blockFocusFallback`): the code's first box. The caller disables the
 * button while its wait runs, with focus still on it, and the boxes are where
 * the new code goes. `null` for any other control: a field disabled while the
 * form submits gets focus back once it is done (the adapters hold which).
 */
export function authFocusFallback(lost: BlockFocusElement): BlockFocusElement | null {
  if (lost.closest(".block-auth-form__resend") == null) return null;
  return blockFirstFocusable(lost.closest(".block-auth-form__field") as BlockFocusElement | null);
}
