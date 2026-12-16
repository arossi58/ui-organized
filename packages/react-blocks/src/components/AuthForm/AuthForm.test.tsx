// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import type { BlockAuthSubmission } from "@ui-organized/blocks-core";
import { AuthForm, type AuthField, type AuthFormProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The code field is a zag pin input, which finds its cells by escaped id;
// jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

const cell = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-auth-field="${name}"]`)!;
const control = (root: ParentNode, name: string) =>
  cell(root, name).querySelector<HTMLInputElement>(".field__control")!;
const boxes = (root: ParentNode, name = "code") => [
  ...cell(root, name).querySelectorAll<HTMLInputElement>(".pin-input__cell"),
];
const errorOf = (root: ParentNode, name: string) =>
  cell(root, name)?.querySelector(".field-error")?.textContent ?? null;
const button = (root: ParentNode) =>
  root.querySelector<HTMLButtonElement>(".block-auth-form__submit button")!;

const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

/** Type into a field as a reader would: React hears the native input event. */
async function type(root: ParentNode, name: string, text: string) {
  const input = control(root, name);
  await act(async () => {
    setValue.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Type a code one box at a time, as a reader would. */
async function typeCode(root: ParentNode, text: string, name = "code") {
  for (const [index, char] of [...text].entries()) {
    const input = boxes(root, name)[index]!;
    await act(async () => {
      input.focus();
      setValue.call(input, char);
      input.dispatchEvent(
        new InputEvent("input", { bubbles: true, inputType: "insertText", data: char }),
      );
    });
  }
}

async function submit(root: ParentNode) {
  await act(async () => button(root).click());
}

const LABELS = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
  code: "Code",
};

const SIGN_IN = {
  mode: "sign-in",
  title: "Sign in",
  labels: LABELS,
  submitLabel: "Sign in",
} satisfies AuthFormProps;

/** A router's link, as a caller would hand it to `renderLink`. */
function RouterLink({ to, children, ...rest }: { to: string; children?: React.ReactNode }) {
  return (
    <a data-router="" href={to} {...rest}>
      {children}
    </a>
  );
}

describe("AuthForm", () => {
  it("renders a titled section with a card in its middle", async () => {
    const { el } = await render(
      <AuthForm {...SIGN_IN} description="Welcome back." logo={<svg data-logo="" />} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-none block-auth-form block-auth-form--centered block-auth-form--sign-in block-auth-form--media-end",
    );
    const inner = section.querySelector(":scope > .block-section__inner")!;
    expect(inner.className).toContain("block-container--full");
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H1");
    expect(title.textContent).toBe("Sign in");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(section.querySelector(".section-header__description")!.textContent).toBe(
      "Welcome back.",
    );
    expect(section.querySelector(".section-header")!.className).toContain("section-header--lg");
    expect(section.querySelector(".section-header")!.className).toContain("section-header--center");

    const layout = inner.querySelector(":scope > .block-auth-form__layout")!;
    expect([...layout.children].map((child) => child.className)).toEqual(["block-auth-form__main"]);
    const panel = layout.querySelector(".block-auth-form__main > .block-auth-form__panel")!;
    expect(panel.classList.contains("card")).toBe(true);
    expect(panel.classList.contains("card--padding-none")).toBe(true);
    expect([...panel.children].map((child) => child.className)).toEqual([
      "block-auth-form__header",
      "block-auth-form__form",
    ]);
    const header = panel.firstElementChild!;
    expect([...header.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-auth-form__logo",
      "section-header",
    ]);
    expect(header.querySelector(".block-auth-form__logo > svg[data-logo]")).not.toBe(null);

    const form = panel.querySelector("form")!;
    expect(form.noValidate).toBe(true);
    expect([...form.children].map((child) => child.className)).toEqual([
      "block-auth-form__fields",
      "block-auth-form__submit",
    ]);
    expect(button(el).type).toBe("submit");
    expect(button(el).textContent).toBe("Sign in");
  });

  it("gives each mode its own fields, labelled by the caller, with their autofill tokens", async () => {
    const fieldsOf = (el: HTMLElement) =>
      [...el.querySelectorAll<HTMLElement>("[data-auth-field]")].map((field) => [
        field.dataset.authField,
        field.className,
      ]);
    const ui = (mode: AuthFormProps["mode"]) => (
      <AuthForm mode={mode} title="Title" labels={LABELS} submitLabel="Go" />
    );
    const { el, rerender } = await render(ui("sign-in"));
    expect(fieldsOf(el)).toEqual([
      ["email", "block-auth-form__field block-auth-form__field--email"],
      ["password", "block-auth-form__field block-auth-form__field--password"],
    ]);
    const email = control(el, "email");
    expect(email.type).toBe("email");
    expect(email.name).toBe("email");
    expect(email.required).toBe(true);
    expect(email.autocomplete).toBe("username");
    expect(el.querySelector(`label[for="${email.id}"]`)!.textContent).toBe("Email");
    const password = control(el, "password");
    expect(password.type).toBe("password");
    expect(password.autocomplete).toBe("current-password");
    expect(el.querySelector(`label[for="${password.id}"]`)!.textContent).toBe("Password");
    // The PasswordInput's own show and hide button.
    expect(cell(el, "password").querySelector("button.input-affix__action")).not.toBe(null);

    await rerender(ui("sign-up"));
    expect(fieldsOf(el).map(([name]) => name)).toEqual(["name", "email", "password"]);
    expect(cell(el, "name").className).toBe("block-auth-form__field block-auth-form__field--text");
    expect(control(el, "name").autocomplete).toBe("name");
    expect(control(el, "email").autocomplete).toBe("email");
    expect(control(el, "password").autocomplete).toBe("new-password");

    await rerender(ui("forgot-password"));
    expect(fieldsOf(el).map(([name]) => name)).toEqual(["email"]);

    await rerender(ui("reset-password"));
    expect(fieldsOf(el).map(([name]) => name)).toEqual(["password", "confirm"]);
    expect(el.querySelector(`label[for="${control(el, "confirm").id}"]`)!.textContent).toBe(
      "Confirm password",
    );

    await rerender(ui("verify"));
    expect(fieldsOf(el)).toEqual([["code", "block-auth-form__field block-auth-form__field--code"]]);
    const pin = cell(el, "code").querySelector(".pin-input")!;
    expect(pin.querySelector(".field__label")!.textContent).toBe("Code");
    expect(boxes(el)).toHaveLength(6);
    expect(boxes(el)[0]!.autocomplete).toBe("one-time-code");
    expect(el.querySelector(".block-section")!.className).toContain("block-auth-form--verify");
  });

  it("draws the caller's fields instead, and relabels them by name", async () => {
    const fields: AuthField[] = [
      {
        name: "handle",
        label: "Username",
        description: "Letters and numbers.",
        placeholder: "vinny",
        autoComplete: "username",
      },
      { name: "pin", label: "PIN", type: "code", length: 4 },
      { name: "handle", label: "Again" },
    ];
    const { el } = await render(
      <AuthForm
        mode="sign-in"
        title="Sign in"
        fields={fields}
        labels={{ pin: "Your PIN" }}
        submitLabel="Go"
      />,
    );
    expect(
      [...el.querySelectorAll<HTMLElement>("[data-auth-field]")].map((f) => f.dataset.authField),
    ).toEqual(["handle", "pin"]);
    const handle = control(el, "handle");
    expect(handle.type).toBe("text");
    expect(handle.placeholder).toBe("vinny");
    expect(handle.required).toBe(false);
    const help = cell(el, "handle").querySelector(".field__description")!;
    expect(help.textContent).toBe("Letters and numbers.");
    expect(handle.getAttribute("aria-describedby")).toContain(help.id);
    expect(boxes(el, "pin")).toHaveLength(4);
    expect(cell(el, "pin").querySelector(".field__label")!.textContent).toBe("Your PIN");
    // Not a one-time code unless the field's token says so.
    expect(boxes(el, "pin")[0]!.autocomplete).not.toBe("one-time-code");
  });

  it("shows what is wrong under each field, focuses the first, and submits nothing", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(<AuthForm {...SIGN_IN} onAuthSubmit={onAuthSubmit} />);
    await type(el, "email", "nope");
    await submit(el);

    expect(onAuthSubmit).not.toHaveBeenCalled();
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");
    expect(errorOf(el, "password")).toBe("This field is required.");
    const email = control(el, "email");
    expect(email.getAttribute("aria-invalid")).toBe("true");
    const error = cell(el, "email").querySelector(".field-error")!;
    expect(email.getAttribute("aria-describedby")).toContain(error.id);
    expect(document.activeElement).toBe(email);
    const password = control(el, "password");
    expect(password.getAttribute("aria-describedby")).toContain(
      cell(el, "password").querySelector(".field-error")!.id,
    );

    // An error leaves when its field changes; the other stays.
    await type(el, "email", "vinny@example.com");
    expect(errorOf(el, "email")).toBe(null);
    expect(errorOf(el, "password")).toBe("This field is required.");
    // The next submit starts from the first field still wrong.
    await submit(el);
    expect(document.activeElement).toBe(password);
  });

  it("hands over the mode and the values, text trimmed and the password as typed", async () => {
    const onAuthSubmit = vi.fn<(submission: BlockAuthSubmission) => void>();
    const onValuesChange = vi.fn();
    const { el } = await render(
      <AuthForm
        mode="sign-up"
        title="Join"
        labels={LABELS}
        submitLabel="Join"
        onAuthSubmit={onAuthSubmit}
        onValuesChange={onValuesChange}
      />,
    );
    await type(el, "name", "  Vinny Rossi ");
    expect(onValuesChange).toHaveBeenLastCalledWith({
      name: "  Vinny Rossi ",
      email: "",
      password: "",
    });
    await type(el, "email", "vinny@example.com");
    await type(el, "password", " pass word ");
    await submit(el);
    expect(onAuthSubmit).toHaveBeenCalledTimes(1);
    expect(onAuthSubmit.mock.calls[0]![0]).toEqual({
      mode: "sign-up",
      values: { name: "Vinny Rossi", email: "vinny@example.com", password: " pass word " },
    });
  });

  it("submits on Enter, through the form", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(
      <AuthForm
        mode="forgot-password"
        title="Reset"
        labels={LABELS}
        submitLabel="Send"
        onAuthSubmit={onAuthSubmit}
      />,
    );
    await type(el, "email", "a@b.co");
    await act(async () => el.querySelector("form")!.requestSubmit());
    expect(onAuthSubmit).toHaveBeenCalledWith({
      mode: "forgot-password",
      values: { email: "a@b.co" },
    });
  });

  it("holds a field to its minLength and the confirm field to the password", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(
      <AuthForm
        mode="reset-password"
        title="New password"
        fields={[
          {
            name: "password",
            label: "New password",
            type: "password",
            required: true,
            minLength: 8,
          },
          { name: "confirm", label: "Confirm", type: "password", required: true },
        ]}
        messages={{ mismatch: "Not the same." }}
        submitLabel="Save"
        onAuthSubmit={onAuthSubmit}
      />,
    );
    await type(el, "password", "short");
    await type(el, "confirm", "shorter");
    await submit(el);
    expect(errorOf(el, "password")).toBe("Use 8 or more characters.");
    expect(errorOf(el, "confirm")).toBe("Not the same.");
    expect(onAuthSubmit).not.toHaveBeenCalled();

    await type(el, "password", "long enough");
    await type(el, "confirm", "long enough");
    await submit(el);
    expect(onAuthSubmit).toHaveBeenCalledWith({
      mode: "reset-password",
      values: { password: "long enough", confirm: "long enough" },
    });
  });

  it("holds its values, or follows the caller's", async () => {
    const { el, rerender } = await render(
      <AuthForm {...SIGN_IN} defaultValues={{ email: "vinny@example.com", password: "secret" }} />,
    );
    expect(control(el, "email").value).toBe("vinny@example.com");
    // A password never starts filled in.
    expect(control(el, "password").value).toBe("");
    await type(el, "email", "other@example.com");
    expect(control(el, "email").value).toBe("other@example.com");

    function Controlled() {
      const [values, setValues] = useState<Record<string, string>>({ email: "a@b.co" });
      return (
        <AuthForm
          {...SIGN_IN}
          values={values}
          onValuesChange={(next) => setValues({ ...next, email: (next.email ?? "").toUpperCase() })}
        />
      );
    }
    await rerender(<Controlled key="controlled" />);
    expect(control(el, "email").value).toBe("a@b.co");
    await type(el, "email", "c@d.co");
    expect(control(el, "email").value).toBe("C@D.CO");
    await type(el, "password", "secret");
    expect(control(el, "password").value).toBe("secret");
  });

  it("never writes a password or a code into markup a server renders", () => {
    const html = renderToStaticMarkup(
      <AuthForm
        mode="sign-in"
        title="Sign in"
        fields={[
          { name: "email", label: "Email", type: "email", defaultValue: "shown@example.com" },
          { name: "password", label: "Password", type: "password", defaultValue: "hunter2" },
          { name: "code", label: "Code", type: "code", defaultValue: "424242" },
        ]}
        defaultValues={{ password: "swordfish", code: "135790" }}
        submitLabel="Go"
      />,
    );
    expect(html).toContain("shown@example.com");
    for (const secret of ["hunter2", "424242", "swordfish", "135790"]) {
      expect(html, secret).not.toContain(secret);
    }
    // Controlled, too: the caller's values wait for the browser.
    const controlled = renderToStaticMarkup(
      <AuthForm
        {...SIGN_IN}
        values={{ email: "shown@example.com", password: "swordfish" }}
        onValuesChange={() => {}}
      />,
    );
    expect(controlled).toContain("shown@example.com");
    expect(controlled).not.toContain("swordfish");
  });

  it("shows a controlled password once it has mounted", async () => {
    const { el } = await render(
      <AuthForm {...SIGN_IN} values={{ email: "a@b.co", password: "swordfish" }} />,
    );
    expect(control(el, "password").value).toBe("swordfish");
  });

  it("shows the caller's errors over its own, until the field changes", async () => {
    const ui = (errors?: Record<string, string>) => <AuthForm {...SIGN_IN} errors={errors} />;
    const { el, rerender } = await render(ui({ email: "No account has that address." }));
    expect(errorOf(el, "email")).toBe("No account has that address.");
    expect(control(el, "email").getAttribute("aria-invalid")).toBe("true");
    await submit(el);
    expect(errorOf(el, "email")).toBe("No account has that address.");
    expect(errorOf(el, "password")).toBe("This field is required.");
    await type(el, "email", "other@example.com");
    expect(errorOf(el, "email")).toBe(null);
    await rerender(ui({ email: "No account has that address." }));
    expect(errorOf(el, "email")).toBe(null);
    await rerender(ui({ email: "Still none." }));
    expect(errorOf(el, "email")).toBe("Still none.");
  });

  it("offers to remember a sign-in, and says whether it was asked to", async () => {
    const onAuthSubmit = vi.fn<(submission: BlockAuthSubmission) => void>();
    const ui = (mode: AuthFormProps["mode"]) => (
      <AuthForm
        {...SIGN_IN}
        mode={mode}
        defaultValues={{ email: "a@b.co" }}
        remember={{ label: "Keep me signed in" }}
        onAuthSubmit={onAuthSubmit}
      />
    );
    const { el, rerender } = await render(ui("sign-in"));
    const row = el.querySelector(".block-auth-form__fields + .block-auth-form__remember")!;
    const box = row.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(box.name).toBe("remember");
    expect(box.checked).toBe(false);
    expect(row.textContent).toBe("Keep me signed in");

    await type(el, "password", "x");
    await submit(el);
    expect(onAuthSubmit.mock.calls[0]![0].remember).toBe(false);
    await act(async () => box.click());
    expect(box.checked).toBe(true);
    await submit(el);
    expect(onAuthSubmit.mock.calls[1]![0].remember).toBe(true);

    // Only signing in has it.
    await rerender(ui("sign-up"));
    expect(el.querySelector(".block-auth-form__remember")).toBe(null);
    await type(el, "name", "Vinny");
    await type(el, "password", "x");
    await submit(el);
    expect("remember" in onAuthSubmit.mock.calls[2]![0]).toBe(false);
  });

  it("starts the remember box ticked when asked", async () => {
    const { el } = await render(
      <AuthForm {...SIGN_IN} remember={{ label: "Keep me signed in", defaultChecked: true }} />,
    );
    expect(el.querySelector<HTMLInputElement>('input[name="remember"]')!.checked).toBe(true);
  });

  it("puts the field link in the first password's cell, after its control", async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const { el, rerender } = await render(
      <AuthForm {...SIGN_IN} fieldLink={{ label: "Forgot password?", href: "/forgot", onClick }} />,
    );
    const password = cell(el, "password");
    expect(password.className).toBe(
      "block-auth-form__field block-auth-form__field--password block-auth-form__field--linked",
    );
    expect([...password.children].map((child) => child.className.split(" ")[0])).toEqual([
      "field",
      "block-auth-form__field-link",
    ]);
    const link = password.querySelector<HTMLAnchorElement>(".block-auth-form__field-link > a")!;
    expect(link.getAttribute("href")).toBe("/forgot");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.textContent).toBe("Forgot password?");
    await act(async () => link.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(cell(el, "email").querySelector(".block-auth-form__field-link")).toBe(null);

    // Only the first of two passwords, and nowhere without one.
    await rerender(
      <AuthForm
        mode="reset-password"
        title="Reset"
        labels={LABELS}
        submitLabel="Save"
        fieldLink={{ label: "Help", href: "/help" }}
      />,
    );
    expect(el.querySelectorAll(".block-auth-form__field-link")).toHaveLength(1);
    expect(cell(el, "password").querySelector(".block-auth-form__field-link")).not.toBe(null);
    await rerender(
      <AuthForm
        mode="forgot-password"
        title="Reset"
        labels={LABELS}
        submitLabel="Send"
        fieldLink={{ label: "Help", href: "/help" }}
      />,
    );
    expect(el.querySelector(".block-auth-form__field-link")).toBe(null);
  });

  it("ends with the footer link, through renderLink when given", async () => {
    const { el } = await render(
      <AuthForm
        {...SIGN_IN}
        fieldLink={{ label: "Forgot?", href: "/forgot" }}
        footerLink={{ text: "New here?", link: { label: "Create an account", href: "/sign-up" } }}
        renderLink={(link) => <RouterLink to={link.href ?? ""} />}
      />,
    );
    const footer = el.querySelector(".block-auth-form__panel > p.block-auth-form__footer")!;
    expect(footer).toBe(el.querySelector(".block-auth-form__panel")!.lastElementChild);
    expect(footer.className).toBe("block-auth-form__footer text-default-body-medium");
    expect(footer.querySelector(".block-auth-form__footer-text")!.textContent).toBe("New here?");
    const link = footer.querySelector("a")!;
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.getAttribute("href")).toBe("/sign-up");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(el.querySelector(".block-auth-form__field-link > a")!.hasAttribute("data-router")).toBe(
      true,
    );
  });

  it("puts the caller's providers under a divider, after the form", async () => {
    const { el, rerender } = await render(
      <AuthForm
        {...SIGN_IN}
        providers={<button type="button">Use a passkey</button>}
        providersLabel="or"
      />,
    );
    const providers = el.querySelector(".block-auth-form__form + .block-auth-form__providers")!;
    expect([...providers.children].map((child) => child.className.split(" ")[0])).toEqual([
      "divider",
      "block-auth-form__providers-list",
    ]);
    const divider = providers.firstElementChild!;
    expect(divider.textContent).toBe("or");
    // A labelled divider is not a separator, so its word is read.
    expect(divider.hasAttribute("role")).toBe(false);
    expect(providers.querySelector(".block-auth-form__providers-list > button")!.textContent).toBe(
      "Use a passkey",
    );
    // Outside the form: a button of the caller's can't submit it.
    expect(el.querySelector("form")!.contains(providers)).toBe(false);

    await rerender(<AuthForm {...SIGN_IN} providers={<button type="button">Passkey</button>} />);
    expect(el.querySelector(".block-auth-form__providers > .divider")!.getAttribute("role")).toBe(
      "separator",
    );
    await rerender(<AuthForm {...SIGN_IN} providersLabel="or" />);
    expect(el.querySelector(".block-auth-form__providers")).toBe(null);
  });

  it("draws the caller's judgement of a password under a field that asks for it", async () => {
    const ui = (props: Partial<AuthFormProps>) => (
      <AuthForm
        mode="sign-up"
        title="Join"
        labels={LABELS}
        submitLabel="Join"
        {...(props as object)}
      />
    );
    const { el, rerender } = await render(ui({}));
    expect(el.querySelector(".block-auth-form__strength")).toBe(null);

    await rerender(ui({ passwordStrength: { score: 2, label: "Fair" } }));
    const strength = cell(el, "password").querySelector(".block-auth-form__strength")!;
    expect(strength.getAttribute("data-score")).toBe("2");
    const meter = strength.querySelector('[role="meter"]')!;
    expect(meter.className).toContain("meter--sm");
    expect(meter.className).toContain("meter--warning");
    expect(meter.getAttribute("aria-valuenow")).toBe("2");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("4");
    expect(meter.getAttribute("aria-label")).toBe("Password strength: Fair");
    expect(meter.querySelector<HTMLElement>(".meter__indicator")!.style.width).toBe("50%");
    const label = strength.querySelector("p.block-auth-form__strength-label")!;
    expect(label.textContent).toBe("Fair");
    // The meter's name says the word already.
    expect(label.getAttribute("aria-hidden")).toBe("true");
    expect(el.querySelectorAll(".block-auth-form__strength")).toHaveLength(1);

    await rerender(
      ui({ passwordStrength: { score: 4, label: "Fort" }, strengthLabel: "Solidité : {label}" }),
    );
    const strong = el.querySelector('.block-auth-form__strength [role="meter"]')!;
    expect(strong.className).toContain("meter--success");
    expect(strong.getAttribute("aria-label")).toBe("Solidité : Fort");

    // Signing in has no field that asks for it.
    await rerender(<AuthForm {...SIGN_IN} passwordStrength={{ score: 2, label: "Fair" }} />);
    expect(el.querySelector(".block-auth-form__strength")).toBe(null);
  });

  it("disables the form and loads the button while submitting", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(
      <AuthForm
        {...SIGN_IN}
        defaultValues={{ email: "a@b.co" }}
        remember={{ label: "Keep me signed in" }}
        status="submitting"
        errorMessage="Nope."
        onAuthSubmit={onAuthSubmit}
      />,
    );
    expect(control(el, "email").disabled).toBe(true);
    expect(control(el, "password").disabled).toBe(true);
    expect(el.querySelector<HTMLInputElement>('input[name="remember"]')!.disabled).toBe(true);
    expect(button(el).getAttribute("aria-busy")).toBe("true");
    expect(button(el).getAttribute("aria-disabled")).toBe("true");
    expect(el.querySelector(".block-auth-form__alert")).toBe(null);
    await act(async () => el.querySelector("form")!.requestSubmit());
    expect(onAuthSubmit).not.toHaveBeenCalled();
  });

  it("raises an alert and keeps what was typed when it fails", async () => {
    const ui = (status: "idle" | "error") => (
      <AuthForm {...SIGN_IN} status={status} errorMessage={<>That did not match.</>} />
    );
    const { el, rerender } = await render(ui("idle"));
    await type(el, "email", "vinny@example.com");
    await type(el, "password", "wrong");
    expect(el.querySelector(".block-auth-form__alert")).toBe(null);
    await rerender(ui("error"));
    const wrapper = el.querySelector("form > .block-auth-form__alert")!;
    expect(wrapper).toBe(el.querySelector("form")!.firstElementChild);
    const alert = wrapper.querySelector(".alert")!;
    expect(alert.getAttribute("role")).toBe("alert");
    expect(alert.className).toContain("alert--error");
    expect(alert.querySelector(".alert__message")!.textContent).toBe("That did not match.");
    expect(control(el, "email").value).toBe("vinny@example.com");
    expect(control(el, "password").value).toBe("wrong");
    expect(control(el, "password").disabled).toBe(false);
  });

  it("shows no alert without a message for it", async () => {
    const { el, rerender } = await render(<AuthForm {...SIGN_IN} status="error" />);
    expect(el.querySelector(".block-auth-form__alert")).toBe(null);
    // And a success without one leaves the form where it is.
    await rerender(<AuthForm {...SIGN_IN} status="success" />);
    expect(el.querySelector(".block-auth-form__result")).toBe(null);
    expect(el.querySelector("form")).not.toBe(null);
  });

  it("puts the success message in the form's place, and moves focus to it", async () => {
    const ui = (status: "idle" | "submitting" | "success") => (
      <AuthForm
        {...SIGN_IN}
        status={status}
        successMessage="You are signed in."
        providers={<button type="button">Passkey</button>}
        footerLink={{ link: { label: "Back", href: "/" } }}
      />
    );
    const { el, rerender } = await render(ui("idle"));
    await type(el, "email", "vinny@example.com");
    await type(el, "password", "secret");
    await rerender(ui("submitting"));
    await rerender(ui("success"));

    const panel = el.querySelector(".block-auth-form__panel")!;
    expect([...panel.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-auth-form__header",
      "block-auth-form__result",
      "block-auth-form__footer",
    ]);
    const result = panel.querySelector<HTMLElement>(".block-auth-form__result")!;
    expect(result.getAttribute("role")).toBe("status");
    expect(result.tabIndex).toBe(-1);
    expect(result.querySelector(".alert")!.className).toContain("alert--success");
    expect(result.querySelector(".alert__message")!.textContent).toBe("You are signed in.");
    expect(document.activeElement).toBe(result);
    expect(el.querySelector("form")).toBe(null);
    expect(el.querySelector(".block-auth-form__providers")).toBe(null);

    // Back to the form: the email is kept, and the password forgotten.
    await rerender(ui("idle"));
    expect(control(el, "email").value).toBe("vinny@example.com");
    expect(control(el, "password").value).toBe("");
  });

  it("submits a code by itself when its last box is filled", async () => {
    const onAuthSubmit = vi.fn<(submission: BlockAuthSubmission) => void>();
    const { el } = await render(
      <AuthForm
        mode="verify"
        title="Check your email"
        labels={LABELS}
        submitLabel="Verify"
        onAuthSubmit={onAuthSubmit}
      />,
    );
    await typeCode(el, "12345");
    expect(onAuthSubmit).not.toHaveBeenCalled();
    await typeCode(el, "123456");
    expect(onAuthSubmit).toHaveBeenCalledTimes(1);
    expect(onAuthSubmit.mock.calls[0]![0]).toEqual({ mode: "verify", values: { code: "123456" } });
  });

  it("waits for the button when autoSubmit is off, and wants every box filled", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(
      <AuthForm
        mode="verify"
        title="Check your email"
        labels={LABELS}
        submitLabel="Verify"
        autoSubmit={false}
        messages={{ code: "All six, please." }}
        onAuthSubmit={onAuthSubmit}
      />,
    );
    await submit(el);
    expect(errorOf(el, "code")).toBe("This field is required.");
    expect(document.activeElement).toBe(boxes(el)[0]);

    await typeCode(el, "123");
    expect(errorOf(el, "code")).toBe(null);
    await submit(el);
    expect(errorOf(el, "code")).toBe("All six, please.");
    expect(boxes(el)[0]!.getAttribute("aria-invalid")).toBe("true");
    // The boxes can't be tied to a message, so the block's own is an alert,
    // straight after the boxes, and the only one.
    const codeError = cell(el, "code").querySelector(":scope > .pin-input + .field-error")!;
    expect(codeError.getAttribute("role")).toBe("alert");
    expect(cell(el, "code").querySelectorAll(".field-error")).toHaveLength(1);
    expect(onAuthSubmit).not.toHaveBeenCalled();

    await typeCode(el, "123456");
    expect(onAuthSubmit).not.toHaveBeenCalled();
    await submit(el);
    expect(onAuthSubmit).toHaveBeenCalledWith({ mode: "verify", values: { code: "123456" } });
  });

  it("does not submit a code the caller filled in", async () => {
    const onAuthSubmit = vi.fn();
    const { el } = await render(
      <AuthForm
        mode="verify"
        title="Check your email"
        labels={LABELS}
        submitLabel="Verify"
        values={{ code: "123456" }}
        onAuthSubmit={onAuthSubmit}
      />,
    );
    expect(
      boxes(el)
        .map((box) => box.value)
        .join(""),
    ).toBe("123456");
    expect(onAuthSubmit).not.toHaveBeenCalled();
  });

  it("offers a second action under a verify form's code", async () => {
    const onResend = vi.fn();
    const ui = (props: Partial<AuthFormProps>) => (
      <AuthForm
        mode="verify"
        title="Check your email"
        labels={LABELS}
        submitLabel="Verify"
        {...(props as object)}
      />
    );
    const { el, rerender } = await render(
      ui({ resend: { label: "Send a new code", onResend, note: "Wait 30 seconds." } }),
    );
    const row = cell(el, "code").querySelector(".block-auth-form__resend")!;
    expect(row).toBe(cell(el, "code").lastElementChild);
    const again = row.querySelector("button")!;
    expect(again.type).toBe("button");
    expect(again.classList.contains("btn--link")).toBe(true);
    expect(again.textContent).toBe("Send a new code");
    expect(row.querySelector("p.block-auth-form__resend-note")!.textContent).toBe(
      "Wait 30 seconds.",
    );
    await act(async () => again.click());
    expect(onResend).toHaveBeenCalledTimes(1);

    await rerender(ui({ resend: { label: "Send a new code", onResend, disabled: true } }));
    expect(el.querySelector<HTMLButtonElement>(".block-auth-form__resend button")!.disabled).toBe(
      true,
    );
    expect(el.querySelector(".block-auth-form__resend-note")).toBe(null);
    await rerender(ui({ resend: { label: "Send a new code", onResend }, status: "submitting" }));
    expect(el.querySelector<HTMLButtonElement>(".block-auth-form__resend button")!.disabled).toBe(
      true,
    );

    // Only verifying has it.
    await rerender(<AuthForm {...SIGN_IN} resend={{ label: "Send a new code", onResend }} />);
    expect(el.querySelector(".block-auth-form__resend")).toBe(null);
  });

  it("puts the terms under the button", async () => {
    const { el } = await render(<AuthForm {...SIGN_IN} terms={<p>You agree to the terms.</p>} />);
    const terms = el.querySelector(".block-auth-form__submit + .block-auth-form__terms")!;
    expect(terms.className).toBe("block-auth-form__terms text-default-body-small");
    expect(terms.textContent).toBe("You agree to the terms.");
    expect(el.querySelector("form")!.lastElementChild).toBe(terms);
  });

  it("sets the form beside its media when split, with a plain panel", async () => {
    const ui = (props: Partial<AuthFormProps>) => (
      <AuthForm {...SIGN_IN} media={<img src="coast.jpg" alt="" />} {...(props as object)} />
    );
    const { el, rerender } = await render(ui({ layout: "split" }));
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-auth-form--split block-auth-form--sign-in");
    expect(section.className).toContain("block-auth-form--media-end");
    const layout = el.querySelector(".block-auth-form__layout")!;
    expect([...layout.children].map((child) => child.className)).toEqual([
      "block-auth-form__main",
      "block-auth-form__media",
    ]);
    const panel = el.querySelector(".block-auth-form__panel")!;
    expect(panel.tagName).toBe("DIV");
    expect(panel.classList.contains("card")).toBe(false);
    expect(el.querySelector(".section-header")!.className).not.toContain("section-header--center");
    expect(layout.querySelector(".block-auth-form__media > img")).not.toBe(null);

    await rerender(ui({ layout: "split", mediaPosition: "start" }));
    expect(el.querySelector("section")!.className).toContain("block-auth-form--media-start");
    // The order in the document doesn't change: the form is first for a reader.
    expect(el.querySelector(".block-auth-form__layout")!.firstElementChild!.className).toBe(
      "block-auth-form__main",
    );

    // Media is the split layout's alone.
    await rerender(ui({ layout: "centered" }));
    expect(el.querySelector(".block-auth-form__media")).toBe(null);
  });

  it("fills the window when asked, and takes a section's own props", async () => {
    const { el } = await render(
      <AuthForm {...SIGN_IN} fill tone="subtle" padding="lg" width="md" headingLevel={2} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-auth-form--fill");
    expect(section.className).toContain("block-section--subtle");
    expect(section.className).toContain("block-section--padding-lg");
    expect(section.querySelector(".block-section__inner")!.className).toContain(
      "block-container--md",
    );
    expect(section.querySelector(".section-header__title")!.tagName).toBe("H2");
  });

  it("forwards its ref, swaps its host, and keeps the caller's props", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <AuthForm
        {...SIGN_IN}
        ref={ref}
        render={<main />}
        id="auth"
        className="mine"
        tone="inverse"
        aria-label="Sign in to the app"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.id).toBe("auth");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    // Named by the caller, so the title doesn't name it too.
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("changes nothing under a right-to-left page but the direction it is told", () => {
    for (const mode of ["sign-in", "verify"] as const) {
      const ui = (
        <AuthForm
          mode={mode}
          title="Title"
          labels={LABELS}
          submitLabel="Go"
          fieldLink={{ label: "Forgot?", href: "/forgot" }}
          remember={{ label: "Keep me signed in" }}
          footerLink={{ text: "New?", link: { label: "Join", href: "/join" } }}
        />
      );
      const ltr = renderToStaticMarkup(ui);
      const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
      expect(ltr, mode).toContain('dir="ltr"');
      expect(rtl, mode).not.toContain('dir="ltr"');
      expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"'), mode).toBe(ltr);
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    const cases: AuthFormProps[] = [
      {
        ...SIGN_IN,
        logo: <svg />,
        remember: { label: "Keep me signed in", defaultChecked: true },
        fieldLink: { label: "Forgot?", href: "/forgot" },
        footerLink: { text: "New?", link: { label: "Join", href: "/join" } },
        providers: <button type="button">Passkey</button>,
        providersLabel: "or",
        status: "error",
        errorMessage: "Nope.",
        values: { email: "a@b.co", password: "swordfish" },
      },
      {
        mode: "sign-up",
        layout: "split",
        title: "Join",
        labels: LABELS,
        submitLabel: "Join",
        passwordStrength: { score: 3, label: "Good" },
        terms: <p>Terms.</p>,
        media: <img src="coast.jpg" alt="" />,
        defaultValues: { name: "Vinny", password: "swordfish" },
      },
      {
        mode: "verify",
        title: "Check your email",
        labels: LABELS,
        submitLabel: "Verify",
        resend: { label: "Again", onResend: () => {}, note: "Soon." },
        values: { code: "123456" },
      },
      { ...SIGN_IN, status: "success", successMessage: "Done." },
    ];
    for (const props of cases) {
      const onAuthSubmit = vi.fn();
      const ui = <AuthForm {...props} onAuthSubmit={onAuthSubmit} />;
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, props.mode).not.toHaveBeenCalled();
      // Shown from the start, so nothing to move focus to, and nothing sent.
      expect(document.activeElement, props.mode).toBe(document.body);
      expect(onAuthSubmit, props.mode).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
