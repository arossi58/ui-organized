import { describe, expect, it } from "vitest";
import {
  AUTH_CODE_LENGTH,
  AUTH_CONFIRM_FIELD,
  AUTH_LABELS,
  AUTH_MESSAGES,
  authCodeLength,
  authConfirmTarget,
  authDefaultFields,
  authFields,
  authInitialValues,
  authLinkedField,
  authShownValues,
  authStrengthLabel,
  authStrengthTone,
  authSubmission,
  blockAuthFormStyles,
  firstInvalidAuthField,
  isAuthCodeComplete,
  isAuthSecret,
  validateAuth,
  type AuthFieldShape,
} from "./auth-form.js";
import { CONTACT_MESSAGES } from "./contact.js";
import * as core from "./index.js";
import type { BlockAuthFieldData, BlockAuthMode } from "./app.js";

const MODES: BlockAuthMode[] = [
  "sign-in",
  "sign-up",
  "forgot-password",
  "reset-password",
  "verify",
];

const LABELS = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
  code: "Code",
};

describe("blockAuthFormStyles", () => {
  it("defaults to a centred card with the media at the end", () => {
    expect(blockAuthFormStyles({ mode: "sign-in" })).toBe(
      "block-auth-form block-auth-form--centered block-auth-form--sign-in block-auth-form--media-end",
    );
  });

  it("names every layout, mode and side, and whether it fills the window", () => {
    for (const mode of MODES) {
      expect(blockAuthFormStyles({ mode })).toContain(`block-auth-form--${mode}`);
    }
    expect(
      blockAuthFormStyles({ layout: "split", mode: "verify", mediaPosition: "start", fill: true }),
    ).toBe(
      "block-auth-form block-auth-form--split block-auth-form--verify block-auth-form--media-start block-auth-form--fill",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockAuthFormStyles).toBe(blockAuthFormStyles);
    expect(core.authDefaultFields).toBe(authDefaultFields);
    expect(core.authFields).toBe(authFields);
    expect(core.authInitialValues).toBe(authInitialValues);
    expect(core.authShownValues).toBe(authShownValues);
    expect(core.validateAuth).toBe(validateAuth);
    expect(core.authSubmission).toBe(authSubmission);
    expect(core.firstInvalidAuthField).toBe(firstInvalidAuthField);
    expect(core.AUTH_MESSAGES).toBe(AUTH_MESSAGES);
    expect(core.AUTH_LABELS).toBe(AUTH_LABELS);
  });
});

describe("authDefaultFields", () => {
  const shape = (mode: BlockAuthMode) =>
    authDefaultFields(mode).map((f) => [f.name, f.type, f.autoComplete]);

  it("gives each mode its fields, with their autofill tokens", () => {
    expect(shape("sign-in")).toEqual([
      ["email", "email", "username"],
      ["password", "password", "current-password"],
    ]);
    expect(shape("sign-up")).toEqual([
      ["name", "text", "name"],
      ["email", "email", "email"],
      ["password", "password", "new-password"],
    ]);
    expect(shape("forgot-password")).toEqual([["email", "email", "email"]]);
    expect(shape("reset-password")).toEqual([
      ["password", "password", "new-password"],
      ["confirm", "password", "new-password"],
    ]);
    expect(shape("verify")).toEqual([["code", "code", "one-time-code"]]);
  });

  it("requires every one, meters only a new account's password, and gives a code six boxes", () => {
    for (const mode of MODES) {
      for (const field of authDefaultFields(mode)) expect(field.required, field.name).toBe(true);
    }
    const strength = (mode: BlockAuthMode) =>
      authDefaultFields(mode)
        .filter((f) => f.strength)
        .map((f) => f.name);
    expect(strength("sign-up")).toEqual(["password"]);
    expect(strength("sign-in")).toEqual([]);
    expect(strength("reset-password")).toEqual([]);
    expect(authDefaultFields("verify")[0]!.length).toBe(6);
  });

  it("has no labels of its own: they come from the caller, by name", () => {
    expect(authDefaultFields("sign-up").map((f) => f.label)).toEqual(["", "", ""]);
    expect(authDefaultFields("sign-up", LABELS).map((f) => f.label)).toEqual([
      "Full name",
      "Email",
      "Password",
    ]);
    expect(authDefaultFields("sign-in", { email: "Work email" }).map((f) => f.label)).toEqual([
      "Work email",
      "",
    ]);
  });
});

describe("authFields", () => {
  it("is the mode's own fields without the caller's", () => {
    expect(authFields("sign-in", undefined, LABELS)).toEqual(authDefaultFields("sign-in", LABELS));
    expect(authFields("verify", null).map((f) => f.name)).toEqual(["code"]);
  });

  it("is the caller's fields when given, each name once, relabelled by `labels`", () => {
    const fields: BlockAuthFieldData[] = [
      { name: "email", label: "Email", type: "email" },
      { name: "pass", label: "Password", type: "password" },
      { name: "email", label: "Again" },
    ];
    const out = authFields("sign-in", fields, { pass: "Passphrase" });
    expect(out.map((f) => [f.name, f.label])).toEqual([
      ["email", "Email"],
      ["pass", "Passphrase"],
    ]);
    // Untouched fields are the caller's own objects.
    expect(out[0]).toBe(fields[0]);
    expect(fields[1]!.label).toBe("Password");
    // An empty list is a form with no fields, not the mode's own.
    expect(authFields("sign-in", [])).toEqual([]);
  });
});

describe("secrets", () => {
  const fields: AuthFieldShape[] = [
    { name: "email", type: "email", defaultValue: "a@b.co" },
    { name: "name" },
    { name: "password", type: "password", defaultValue: "hunter2" },
    { name: "code", type: "code" },
  ];

  it("knows a password and a code as secrets", () => {
    expect(fields.map(isAuthSecret)).toEqual([false, false, true, true]);
  });

  it("starts a password and a code empty whatever the defaults say", () => {
    expect(authInitialValues(fields)).toEqual({
      email: "a@b.co",
      name: "",
      password: "",
      code: "",
    });
    expect(
      authInitialValues(fields, {
        email: "c@d.co",
        name: "Vinny",
        password: "secret",
        code: "123456",
        extra: "x",
      }),
    ).toEqual({ email: "c@d.co", name: "Vinny", password: "", code: "" });
    expect(authInitialValues(fields, null).name).toBe("");
  });

  it("shows a secret only once mounted", () => {
    const values = { email: "c@d.co", password: "secret", code: "123456", extra: "x" };
    expect(authShownValues(fields, values, false)).toEqual({
      email: "c@d.co",
      name: "",
      password: "",
      code: "",
    });
    expect(authShownValues(fields, values, true)).toEqual({
      email: "c@d.co",
      name: "",
      password: "secret",
      code: "123456",
    });
    expect(authShownValues(fields, undefined, true)).toEqual({
      email: "",
      name: "",
      password: "",
      code: "",
    });
  });
});

describe("authCodeLength", () => {
  it("is the field's length when that is a whole number above 0, else 6", () => {
    expect(AUTH_CODE_LENGTH).toBe(6);
    expect(authCodeLength({})).toBe(6);
    expect(authCodeLength({ length: 4 })).toBe(4);
    expect(authCodeLength({ length: 0 })).toBe(6);
    expect(authCodeLength({ length: -2 })).toBe(6);
    expect(authCodeLength({ length: 4.5 })).toBe(6);
    expect(authCodeLength({ length: Number.NaN })).toBe(6);
  });

  it("knows a finished code", () => {
    expect(isAuthCodeComplete({}, "12345")).toBe(false);
    expect(isAuthCodeComplete({}, "123456")).toBe(true);
    expect(isAuthCodeComplete({ length: 4 }, "1234")).toBe(true);
    expect(isAuthCodeComplete({ length: 4 }, undefined)).toBe(false);
  });
});

describe("authConfirmTarget and authLinkedField", () => {
  it("matches `confirm` to the first other password", () => {
    expect(AUTH_CONFIRM_FIELD).toBe("confirm");
    expect(authConfirmTarget(authDefaultFields("reset-password"))).toBe("password");
    expect(
      authConfirmTarget([
        { name: "confirm", type: "password" },
        { name: "next", type: "password" },
      ]),
    ).toBe("next");
    // No confirm field, or nothing for it to repeat.
    expect(authConfirmTarget(authDefaultFields("sign-in"))).toBe(null);
    expect(authConfirmTarget([{ name: "confirm", type: "password" }])).toBe(null);
    expect(
      authConfirmTarget([
        { name: "email", type: "email" },
        { name: "confirm", type: "password" },
      ]),
    ).toBe(null);
  });

  it("puts the field link on the first password", () => {
    expect(authLinkedField(authDefaultFields("sign-in"))).toBe("password");
    expect(authLinkedField(authDefaultFields("reset-password"))).toBe("password");
    expect(authLinkedField(authDefaultFields("forgot-password"))).toBe(null);
    expect(authLinkedField([])).toBe(null);
  });
});

describe("validateAuth", () => {
  const signUp = authDefaultFields("sign-up");
  const reset = authDefaultFields("reset-password");
  const verify = authDefaultFields("verify");

  it("extends Contact's messages", () => {
    expect(AUTH_MESSAGES).toEqual({
      ...CONTACT_MESSAGES,
      minLength: "Use {count} or more characters.",
      mismatch: "The passwords do not match.",
      code: "Enter the whole code.",
    });
  });

  it("passes a form with nothing wrong", () => {
    expect(
      validateAuth(signUp, { name: "Vinny", email: "vinny@example.com", password: "x" }),
    ).toEqual({});
    expect(validateAuth([], {})).toEqual({});
  });

  it("requires what is required, trimming text and taking a secret as typed", () => {
    expect(validateAuth(signUp, { name: "   ", email: "", password: "" })).toEqual({
      name: AUTH_MESSAGES.required,
      email: AUTH_MESSAGES.required,
      password: AUTH_MESSAGES.required,
    });
    // Spaces are a password, if an unwise one.
    expect(validateAuth(signUp, { name: "R", email: "r@example.com", password: "   " })).toEqual(
      {},
    );
    // Not required and empty is fine, whatever else the field asks.
    expect(
      validateAuth(
        [
          { name: "email", type: "email" },
          { name: "nick", minLength: 3 },
          { name: "code", type: "code" },
        ],
        {},
      ),
    ).toEqual({});
  });

  it("checks an email's shape", () => {
    expect(validateAuth(signUp, { name: "R", email: "vinny@", password: "x" })).toEqual({
      email: AUTH_MESSAGES.email,
    });
    expect(
      validateAuth(signUp, { name: "R", email: " vinny@example.com ", password: "x" }),
    ).toEqual({});
  });

  it("holds a field to its minLength, counted as typed for a secret", () => {
    const fields: AuthFieldShape[] = [
      { name: "handle", minLength: 3 },
      { name: "password", type: "password", minLength: 8, required: true },
    ];
    expect(validateAuth(fields, { handle: " ab ", password: "1234567" })).toEqual({
      handle: "Use 3 or more characters.",
      password: "Use 8 or more characters.",
    });
    expect(validateAuth(fields, { handle: "abc", password: "1234 678" })).toEqual({});
    expect(
      validateAuth(
        fields,
        { handle: "a", password: "12345678" },
        { minLength: "At least {count}." },
      ),
    ).toEqual({ handle: "At least 3." });
  });

  it("holds the confirm field to the password it repeats", () => {
    expect(validateAuth(reset, { password: "one two", confirm: "one two" })).toEqual({});
    expect(validateAuth(reset, { password: "one two", confirm: "one  two" })).toEqual({
      confirm: AUTH_MESSAGES.mismatch,
    });
    // Empty, it is required first.
    expect(validateAuth(reset, { password: "x", confirm: "" })).toEqual({
      confirm: AUTH_MESSAGES.required,
    });
    // Nothing to repeat, nothing to match.
    expect(validateAuth([{ name: "confirm", type: "password" }], { confirm: "anything" })).toEqual(
      {},
    );
  });

  it("holds a field to the one its `matches` names, before the `confirm` fallback", () => {
    // The default confirm field says what it repeats.
    expect(reset.find((field) => field.name === "confirm")?.matches).toBe("password");
    const fields: AuthFieldShape[] = [
      { name: "email", type: "email" },
      { name: "again", type: "email", matches: "email" },
      { name: "first", type: "password" },
      { name: "second", type: "password" },
      { name: "confirm", type: "password", matches: "second" },
    ];
    const values = { email: "a@b.co", again: "a@b.co", first: "one", second: "two" };
    expect(validateAuth(fields, { ...values, confirm: "two" })).toEqual({});
    // Without `matches`, `confirm` would have been held to `first`.
    expect(validateAuth(fields, { ...values, confirm: "one" })).toEqual({
      confirm: AUTH_MESSAGES.mismatch,
    });
    expect(validateAuth(fields, { ...values, again: "c@d.co", confirm: "two" })).toEqual({
      again: AUTH_MESSAGES.mismatch,
    });
  });

  it("wants every box of a code filled", () => {
    expect(validateAuth(verify, { code: "" })).toEqual({ code: AUTH_MESSAGES.required });
    expect(validateAuth(verify, { code: "12345" })).toEqual({ code: AUTH_MESSAGES.code });
    expect(validateAuth(verify, { code: "123456" })).toEqual({});
    expect(validateAuth([{ name: "code", type: "code", length: 4 }], { code: "1234" })).toEqual({});
  });

  it("says each thing in the caller's words", () => {
    const messages = {
      required: "Fill this in.",
      email: "Not an address.",
      mismatch: "Not the same.",
      code: "All of it.",
    };
    expect(validateAuth(signUp, { email: "x" }, messages)).toEqual({
      name: "Fill this in.",
      email: "Not an address.",
      password: "Fill this in.",
    });
    expect(validateAuth(reset, { password: "a", confirm: "b" }, messages)).toEqual({
      confirm: "Not the same.",
    });
    expect(validateAuth(verify, { code: "1" }, messages)).toEqual({ code: "All of it." });
    // A message left out falls back to the default.
    expect(validateAuth(verify, { code: "1" }, { required: "Fill this in." })).toEqual({
      code: AUTH_MESSAGES.code,
    });
  });
});

describe("firstInvalidAuthField", () => {
  it("is the first field, in the form's order, with an error", () => {
    const fields = authDefaultFields("sign-up");
    expect(firstInvalidAuthField(fields, { password: "x", email: "y" })).toBe("email");
    expect(firstInvalidAuthField(fields, {})).toBe(null);
    expect(firstInvalidAuthField(fields, { unknown: "x" })).toBe(null);
    expect(firstInvalidAuthField(fields, { name: "" })).toBe(null);
  });
});

describe("authSubmission", () => {
  it("hands over the mode and the values, trimming text and leaving secrets as typed", () => {
    expect(
      authSubmission("sign-up", authDefaultFields("sign-up"), {
        name: "  Vinny Rossi ",
        email: " vinny@example.com",
        password: " pass word ",
        stray: "x",
      }),
    ).toEqual({
      mode: "sign-up",
      values: { name: "Vinny Rossi", email: "vinny@example.com", password: " pass word " },
    });
    expect(authSubmission("verify", authDefaultFields("verify"), {})).toEqual({
      mode: "verify",
      values: { code: "" },
    });
  });

  it("carries `remember` only when the form has the box", () => {
    const fields = authDefaultFields("sign-in");
    const values = { email: "a@b.co", password: "x" };
    expect("remember" in authSubmission("sign-in", fields, values)).toBe(false);
    expect("remember" in authSubmission("sign-in", fields, values, null)).toBe(false);
    expect(authSubmission("sign-in", fields, values, false).remember).toBe(false);
    expect(authSubmission("sign-in", fields, values, true).remember).toBe(true);
  });
});

describe("strength", () => {
  it("colours a score, and leaves none uncoloured", () => {
    expect(([0, 1, 2, 3, 4] as const).map(authStrengthTone)).toEqual([
      "default",
      "error",
      "warning",
      "success",
      "success",
    ]);
  });

  it("names the meter with the strength's own word", () => {
    expect(authStrengthLabel({ label: "Fair" })).toBe("Password strength: Fair");
    expect(authStrengthLabel({ label: "Fort" }, "Mot de passe : {label}")).toBe(
      "Mot de passe : Fort",
    );
  });

  it("puts the word in as it is, whatever characters it holds", () => {
    expect(authStrengthLabel({ label: "$& $1" })).toBe("Password strength: $& $1");
  });
});
