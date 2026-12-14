// Wave 5's app blocks (AuthForm, SettingsSection, BillingOverview,
// ProfileHeader, ResourcePage, DashboardPanel and ServiceStatus) in jsdom. Each
// imports the library's components, which a jsdom suite can't server-render
// (BLOCKS.md, "Ports"), so the hydration check renders them on the server in a
// child Node process (ssr-render.fixture.mjs, through Vite's ssrLoadModule) and
// hydrates that.
import { execFileSync } from "node:child_process";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  tick,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  AuthForm,
  BillingOverview,
  DashboardPanel,
  ProfileHeader,
  ResourcePage,
  ServiceStatus,
  SettingsSection,
  worstServiceState,
} from "./index.js";
import AppBound from "./AppBound.fixture.svelte";
import AppLinkOverride from "./AppLinkOverride.fixture.svelte";
import type {
  AuthField,
  BillingPlan,
  BillingUpcoming,
  BillingUsageMeter,
  DashboardPanelRange,
  DashboardPanelStat,
  ProfileHeaderProfile,
  ProfileHeaderStat,
  ResourcePageView,
  ServiceStatusIncident,
  ServiceStatusService,
  ServiceStatusState,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; the library measures with one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollTo ??= function () {};
  Element.prototype.scrollIntoView ??= function () {};
  (globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
    escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
  };
});

/** Ark mounts a portal and settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

/** Presses a control as a pointer does: focus, then click. */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function type(input: HTMLInputElement, value: string) {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

function key(el: Element, name: string, init: KeyboardEventInit = {}) {
  el.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );
  flushSync();
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  // zag measures a frame after a change, unmounted or not, and Svelte warns
  // when that reads a destroyed component's state. Let the frame pass here.
  if (!vi.isFakeTimers()) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  return target.firstElementChild as HTMLElement;
}

const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));
const slot = (name: string): Snippet => markup(`<div data-slot="${name}">${name}</div>`);
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;
const strip = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");
const slotted = (root: ParentNode, name: string) => root.querySelector(`[data-slot="${name}"]`);
const submitForm = (root: ParentNode) => {
  root
    .querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  flushSync();
};

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function expectNamedByTitle(root: Element, title: string, level: number) {
  const span = root.querySelector(`.section-header--lg h${level}.section-header__title > span`)!;
  expect(span.textContent).toBe(title);
  expect(span.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

/** A root named by its own heading's id (the blocks that are not Section bands). */
function expectNamedByHeading(root: Element, selector: string, title: string, level: number) {
  const heading = root.querySelector(selector)!;
  expect(heading.tagName).toBe(`H${level}`);
  expect(heading.textContent?.trim()).toBe(title);
  expect(heading.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(heading.id);
}

// ── AuthForm ────────────────────────────────────────────────────────────────

const cellOf = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-auth-field="${name}"]`)!;
const control = (root: ParentNode, name: string) =>
  cellOf(root, name).querySelector<HTMLInputElement>(".field__control")!;
const pinCells = (root: ParentNode, name: string) =>
  all(cellOf(root, name), ".pin-input__cell") as HTMLInputElement[];

const SIGN_IN = { email: "Email", password: "Password" };

describe("AuthForm", () => {
  it("renders a titled section with a card in its middle, named by its title", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Sign in",
    });
    expect(root.tagName).toBe("SECTION");
    for (const name of [
      "block-section--padding-none",
      "block-auth-form",
      "block-auth-form--centered",
      "block-auth-form--sign-in",
      "block-auth-form--media-end",
    ]) {
      expect(root.classList.contains(name)).toBe(true);
    }
    expect(root.querySelector(".block-container--full")).not.toBeNull();
    expect(root.querySelector(".card.block-auth-form__panel")).not.toBeNull();
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    expectNamedByTitle(root, "Sign in", 1);
    expect(root.querySelector("form")!.noValidate).toBe(true);
    expect(text(root.querySelector('button[type="submit"]'))).toBe("Sign in");
    // Nothing it wasn't given.
    for (const absent of [
      ".block-auth-form__logo",
      ".block-auth-form__remember",
      ".block-auth-form__providers",
      ".block-auth-form__footer",
      ".block-auth-form__terms",
      ".block-auth-form__alert",
      ".block-auth-form__field-link",
      ".block-auth-form__strength",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("gives each mode its own fields, with their types and autofill tokens", () => {
    const fields = (
      mode: "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "verify",
    ) => {
      const root = render(AuthForm, {
        mode,
        title: mode,
        labels: {
          name: "Name",
          email: "Email",
          password: "Password",
          confirm: "Confirm",
          code: "Code",
        },
        submitLabel: "Go",
      });
      const cells = all(root, "[data-auth-field]").map((cell) => [
        cell.getAttribute("data-auth-field"),
        [...cell.classList].find(
          (c) => c.startsWith("block-auth-form__field--") && c !== "block-auth-form__field--linked",
        ),
      ]);
      unmount(app!);
      app = undefined;
      target!.remove();
      return cells;
    };
    expect(fields("sign-in")).toEqual([
      ["email", "block-auth-form__field--email"],
      ["password", "block-auth-form__field--password"],
    ]);
    expect(fields("sign-up").map(([name]) => name)).toContain("password");
    expect(fields("forgot-password")).toEqual([["email", "block-auth-form__field--email"]]);
    expect(fields("reset-password").map(([name]) => name)).toEqual(["password", "confirm"]);
    expect(fields("verify")).toEqual([["code", "block-auth-form__field--code"]]);

    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
    });
    expect(control(root, "email").type).toBe("email");
    expect(control(root, "email").getAttribute("autocomplete")).toBe("username");
    expect(control(root, "password").type).toBe("password");
    expect(control(root, "password").getAttribute("autocomplete")).toBe("current-password");
  });

  it("draws the caller's fields instead, and relabels them by name", () => {
    const fields: AuthField[] = [
      { name: "user", label: "User", type: "text", required: true },
      { name: "pin", label: "PIN", type: "code", length: 4 },
    ];
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      fields,
      labels: { user: "Username" },
      submitLabel: "Go",
    });
    expect(all(root, "[data-auth-field]").map((c) => c.getAttribute("data-auth-field"))).toEqual([
      "user",
      "pin",
    ]);
    expect(text(cellOf(root, "user").querySelector("label"))).toContain("Username");
    expect(pinCells(root, "pin")).toHaveLength(4);
  });

  it("shows what is wrong under each field, focuses the first, and submits nothing", async () => {
    const onAuthSubmit = vi.fn();
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      onAuthSubmit,
    });
    submitForm(root);
    await settle();
    expect(onAuthSubmit).not.toHaveBeenCalled();
    expect(text(cellOf(root, "email").querySelector(".field-error"))).not.toBe("");
    expect(text(cellOf(root, "password").querySelector(".field-error"))).not.toBe("");
    expect(document.activeElement).toBe(control(root, "email"));
    // An error leaves its field when the reader changes it.
    type(control(root, "email"), "nope");
    await settle();
    expect(cellOf(root, "email").querySelector(".field-error")).toBeNull();
    submitForm(root);
    await settle();
    expect(text(cellOf(root, "email").querySelector(".field-error"))).not.toBe("");
  });

  it("hands over the mode and the values, text trimmed and the password as typed", async () => {
    const onAuthSubmit = vi.fn();
    const onValuesChange = vi.fn();
    const root = render(AuthForm, {
      mode: "sign-up",
      title: "Sign up",
      labels: { name: "Name", email: "Email", password: "Password" },
      submitLabel: "Go",
      onAuthSubmit,
      onValuesChange,
    });
    type(control(root, "name"), "  Rowan Hale ");
    type(control(root, "email"), "rowan@example.com");
    type(control(root, "password"), " pass word ");
    expect(onValuesChange).toHaveBeenLastCalledWith({
      name: "  Rowan Hale ",
      email: "rowan@example.com",
      password: " pass word ",
    });
    submitForm(root);
    await settle();
    expect(onAuthSubmit).toHaveBeenCalledTimes(1);
    expect(onAuthSubmit.mock.calls[0]![0]).toMatchObject({
      mode: "sign-up",
      values: { name: "Rowan Hale", email: "rowan@example.com", password: " pass word " },
    });
  });

  it("holds a field to its minLength and the confirm field to the password", async () => {
    const onAuthSubmit = vi.fn();
    const root = render(AuthForm, {
      mode: "reset-password",
      title: "Reset",
      labels: { password: "Password", confirm: "Confirm" },
      fields: [
        { name: "password", label: "Password", type: "password", required: true, minLength: 8 },
        {
          name: "confirm",
          label: "Confirm",
          type: "password",
          required: true,
          matches: "password",
        },
      ],
      submitLabel: "Go",
      onAuthSubmit,
    });
    // `matches` and `minLength` are the block's rules, never the input's attributes.
    expect(control(root, "confirm").hasAttribute("matches")).toBe(false);
    type(control(root, "password"), "short");
    type(control(root, "confirm"), "other");
    submitForm(root);
    await settle();
    expect(onAuthSubmit).not.toHaveBeenCalled();
    expect(text(cellOf(root, "password").querySelector(".field-error"))).not.toBe("");
    expect(text(cellOf(root, "confirm").querySelector(".field-error"))).not.toBe("");
    type(control(root, "password"), "long enough");
    type(control(root, "confirm"), "long enough");
    submitForm(root);
    await settle();
    expect(onAuthSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows the caller's errors over its own, until the field changes", async () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      defaultValues: { email: "a@b.co" },
      errors: { email: "That address has no account." },
    });
    expect(text(cellOf(root, "email").querySelector(".field-error"))).toBe(
      "That address has no account.",
    );
    type(control(root, "email"), "c@d.co");
    await settle();
    expect(cellOf(root, "email").querySelector(".field-error")).toBeNull();
  });

  it("starts from defaultValues, but never from a default password", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      defaultValues: { email: "a@b.co", password: "secret" },
    });
    expect(control(root, "email").value).toBe("a@b.co");
    expect(control(root, "password").value).toBe("");
  });

  it("follows bound values both ways, and shows a bound password once mounted", async () => {
    const root = render(AppBound, {
      range: {
        label: "Range",
        options: [
          { value: "7d", label: "7 days" },
          { value: "30d", label: "30 days" },
        ],
      },
      views: [
        { id: "all", label: "All" },
        { id: "unpaid", label: "Unpaid" },
      ],
    });
    void root;
    const form = target!.querySelector<HTMLElement>(".block-auth-form")!;
    const bound = () => target!.querySelector('[data-bound="values"]')!.textContent;
    expect(control(form, "email").value).toBe("a@b.co");
    type(control(form, "email"), "x@y.co");
    expect(JSON.parse(bound()!)).toEqual({ email: "x@y.co", password: "" });
    press(target!.querySelector('[data-set="values"]')!);
    await settle();
    expect(control(form, "email").value).toBe("c@d.co");
    expect(control(form, "password").value).toBe("hunter22");
  });

  it("offers to remember a sign-in, and says whether it was asked to", async () => {
    const onAuthSubmit = vi.fn();
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      defaultValues: { email: "a@b.co" },
      remember: { label: "Keep me signed in", defaultChecked: true },
      onAuthSubmit,
    });
    const box = root.querySelector<HTMLInputElement>(
      '.block-auth-form__remember input[name="remember"]',
    )!;
    expect(box.checked).toBe(true);
    type(control(root, "password"), "pw");
    submitForm(root);
    await settle();
    expect(onAuthSubmit.mock.calls[0]![0].remember).toBe(true);

    // Only a sign-in remembers.
    unmount(app!);
    app = undefined;
    const other = render(AuthForm, {
      mode: "forgot-password",
      title: "Forgot",
      labels: { email: "Email" },
      submitLabel: "Go",
      remember: { label: "Keep me signed in" },
    });
    expect(other.querySelector(".block-auth-form__remember")).toBeNull();
  });

  it("puts the field link in the first password's cell, after its control, and the footer link last", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      fieldLink: { label: "Forgot password?", href: "#forgot" },
      footerLink: { text: "New here?", link: { label: "Create an account", href: "#sign-up" } },
    });
    const cell = cellOf(root, "password");
    expect(cell.classList.contains("block-auth-form__field--linked")).toBe(true);
    expect(cell.lastElementChild!.classList.contains("block-auth-form__field-link")).toBe(true);
    const fieldLink = cell.querySelector<HTMLAnchorElement>(".block-auth-form__field-link a")!;
    expect(fieldLink.getAttribute("href")).toBe("#forgot");
    expect(cellOf(root, "email").querySelector(".block-auth-form__field-link")).toBeNull();
    const footer = root.querySelector(".block-auth-form__panel")!.lastElementChild!;
    expect(footer.className).toContain("block-auth-form__footer");
    expect(text(footer.querySelector(".block-auth-form__footer-text"))).toBe("New here?");
    expect(footer.querySelector("a")!.getAttribute("href")).toBe("#sign-up");
  });

  it("routes its links through the `link` snippet", () => {
    render(AppLinkOverride, { profile: { name: "Rowan" }, stats: [] });
    const form = target!.querySelector(".block-auth-form")!;
    const routed = all(form, "a[data-router]").map((a) => [a.getAttribute("href"), text(a)]);
    expect(routed).toEqual([
      ["#routed-forgot", "Forgot password?"],
      ["#routed-sign-up", "Create an account"],
    ]);
  });

  it("puts the caller's providers under a labelled divider, after the form", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      providers: slot("providers"),
      providersLabel: "or",
    });
    const providers = root.querySelector(".block-auth-form__providers")!;
    expect(providers.previousElementSibling!.tagName).toBe("FORM");
    expect(text(providers.querySelector(".divider"))).toBe("or");
    expect(
      slotted(providers.querySelector(".block-auth-form__providers-list")!, "providers"),
    ).not.toBeNull();
  });

  it("draws a label without providers as nothing", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      providersLabel: "or",
    });
    expect(root.querySelector(".block-auth-form__providers")).toBeNull();
  });

  it("draws the caller's judgement of a password under a field that asks for it", () => {
    const root = render(AuthForm, {
      mode: "sign-up",
      title: "Sign up",
      labels: { name: "Name", email: "Email", password: "Password" },
      submitLabel: "Go",
      passwordStrength: { score: 2, label: "Fair" },
    });
    const strength = cellOf(root, "password").querySelector(".block-auth-form__strength")!;
    expect(strength.getAttribute("data-score")).toBe("2");
    expect(strength.querySelector('[role="meter"], [data-scope="progress"]')).not.toBeNull();
    const label = strength.querySelector(".block-auth-form__strength-label")!;
    expect(label.getAttribute("aria-hidden")).toBe("true");
    expect(text(label)).toBe("Fair");
    expect(strength.innerHTML).toContain("Password strength: Fair");
  });

  it("disables the form and loads the button while submitting, and sends nothing", async () => {
    const onAuthSubmit = vi.fn();
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      status: "submitting",
      defaultValues: { email: "a@b.co" },
      remember: { label: "Remember" },
      onAuthSubmit,
    });
    expect(control(root, "email").disabled).toBe(true);
    expect(control(root, "password").disabled).toBe(true);
    expect(root.querySelector<HTMLInputElement>('input[name="remember"]')!.disabled).toBe(true);
    expect(root.querySelector('button[type="submit"]')!.hasAttribute("data-loading")).toBe(true);
    submitForm(root);
    await settle();
    expect(onAuthSubmit).not.toHaveBeenCalled();
  });

  it("raises an alert and keeps what was typed when it fails, but only with a message", () => {
    const props = {
      mode: "sign-in" as const,
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      defaultValues: { email: "a@b.co" },
      status: "error" as const,
    };
    const bare = render(AuthForm, props);
    expect(bare.querySelector(".block-auth-form__alert")).toBeNull();
    unmount(app!);
    app = undefined;
    const root = render(AuthForm, { ...props, errorMessage: slot("errorMessage") });
    const alert = root.querySelector("form")!.firstElementChild!;
    expect(alert.className).toBe("block-auth-form__alert");
    expect(slotted(alert, "errorMessage")).not.toBeNull();
    expect(control(root, "email").value).toBe("a@b.co");
  });

  it("puts the success message in the form's place, and moves focus to it on the change", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state({
      mode: "sign-in" as const,
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      providers: slot("providers"),
      footerLink: { link: { label: "Back", href: "#back" } },
      successMessage: slot("successMessage"),
      status: "idle" as "idle" | "success",
    });
    app = mount(AuthForm, { target, props });
    flushSync();
    const root = target.firstElementChild!;
    type(control(root, "password"), "secret");
    props.status = "success";
    flushSync();
    await settle();
    const result = root.querySelector<HTMLElement>(".block-auth-form__result")!;
    expect(result.getAttribute("role")).toBe("status");
    expect(result.getAttribute("tabindex")).toBe("-1");
    expect(slotted(result, "successMessage")).not.toBeNull();
    expect(root.querySelector("form")).toBeNull();
    expect(root.querySelector(".block-auth-form__providers")).toBeNull();
    expect(root.querySelector(".block-auth-form__footer")).not.toBeNull();
    expect(document.activeElement).toBe(result);
    // The password typed before is forgotten.
    props.status = "idle";
    flushSync();
    expect(control(root, "password").value).toBe("");
  });

  it("does not move focus to a success it starts with", async () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      status: "success",
      successMessage: slot("successMessage"),
    });
    await settle();
    expect(root.querySelector(".block-auth-form__result")).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("draws a code as PinInput boxes, its error after them, as an alert", async () => {
    const root = render(AuthForm, {
      mode: "verify",
      title: "Verify",
      labels: { code: "Code" },
      submitLabel: "Verify",
      autoSubmit: false,
    });
    expect(pinCells(root, "code")).toHaveLength(6);
    submitForm(root);
    await settle();
    const errors = all(cellOf(root, "code"), ".field-error");
    expect(errors).toHaveLength(1);
    expect(errors[0]!.getAttribute("role")).toBe("alert");
    expect(document.activeElement).toBe(pinCells(root, "code")[0]);
  });

  it("offers a second action under a verify form's code, disabled as asked", () => {
    const onResend = vi.fn();
    const root = render(AuthForm, {
      mode: "verify",
      title: "Verify",
      labels: { code: "Code" },
      submitLabel: "Verify",
      resend: { label: "Send a new code", note: "Check your spam folder." },
      onResend,
    });
    const resend = cellOf(root, "code").querySelector(".block-auth-form__resend")!;
    const button = resend.querySelector("button")!;
    expect(button.getAttribute("type")).toBe("button");
    press(button);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(text(resend.querySelector(".block-auth-form__resend-note"))).toBe(
      "Check your spam folder.",
    );
  });

  it("puts the terms under the button and a logo over the header", () => {
    const root = render(AuthForm, {
      mode: "sign-up",
      title: "Sign up",
      labels: { name: "Name", email: "Email", password: "Password" },
      submitLabel: "Go",
      terms: slot("terms"),
      logo: slot("logo"),
    });
    const terms = root.querySelector(".block-auth-form__terms")!;
    expect(terms.previousElementSibling!.className).toBe("block-auth-form__submit");
    expect(slotted(terms, "terms")).not.toBeNull();
    expect(
      slotted(root.querySelector(".block-auth-form__header > .block-auth-form__logo")!, "logo"),
    ).not.toBeNull();
  });

  it("sets the form beside its media when split, with a plain panel, and ignores media centered", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      layout: "split",
      mediaPosition: "start",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      media: slot("media"),
    });
    expect(root.classList.contains("block-auth-form--split")).toBe(true);
    expect(root.classList.contains("block-auth-form--media-start")).toBe(true);
    const panel = root.querySelector(".block-auth-form__panel")!;
    expect(panel.classList.contains("card")).toBe(false);
    expect(root.querySelector(".section-header--center")).toBeNull();
    const layout = root.querySelector(".block-auth-form__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-auth-form__main",
      "block-auth-form__media",
    ]);
    unmount(app!);
    app = undefined;
    const centered = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      media: slot("media"),
    });
    expect(centered.querySelector(".block-auth-form__media")).toBeNull();
  });

  it("fills the window when asked, swaps its host, and keeps the caller's props", () => {
    const root = render(AuthForm, {
      mode: "sign-in",
      title: "Sign in",
      labels: SIGN_IN,
      submitLabel: "Go",
      fill: true,
      as: "main",
      class: "mine",
      tone: "inverse",
      "aria-label": "Account",
      "data-x": "1",
    } as never);
    expect(root.tagName).toBe("MAIN");
    expect(root.classList.contains("block-auth-form--fill")).toBe(true);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.getAttribute("data-x")).toBe("1");
    expect(root.getAttribute("aria-label")).toBe("Account");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── SettingsSection ─────────────────────────────────────────────────────────

describe("SettingsSection", () => {
  it("renders a section named by its title, with nothing it wasn't given", () => {
    const root = render(SettingsSection, { title: "Profile" });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toContain("block-settings-section");
    expect(root.className).toContain("block-settings-section--default");
    expect(root.className).toContain("block-settings-section--side");
    expectNamedByHeading(root, ".block-settings-section__title", "Profile", 2);
    for (const absent of [
      ".block-settings-section__description",
      ".block-settings-section__actions",
      ".block-settings-section__controls",
      ".block-settings-section__footer",
      ".card",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("draws card and danger in a Card, and names each variant and layout", () => {
    for (const variant of ["card", "danger"] as const) {
      const root = render(SettingsSection, { title: "T", variant, layout: "stacked" });
      expect(root.className).toContain(`block-settings-section--${variant}`);
      expect(root.className).toContain("block-settings-section--stacked");
      expect(root.querySelector(".card.block-settings-section__layout")).not.toBeNull();
      unmount(app!);
      app = undefined;
    }
  });

  it("draws its description, actions, controls and footer note, and its own heading level", () => {
    const root = render(SettingsSection, {
      title: "Profile",
      description: "How others see you.",
      headingLevel: 3,
      actions: slot("actions"),
      children: slot("children"),
      footer: slot("footer"),
    });
    expectNamedByHeading(root, ".block-settings-section__title", "Profile", 3);
    expect(text(root.querySelector(".block-settings-section__description"))).toBe(
      "How others see you.",
    );
    expect(
      slotted(root.querySelector(".block-settings-section__actions")!, "actions"),
    ).not.toBeNull();
    expect(
      slotted(root.querySelector(".block-settings-section__controls")!, "children"),
    ).not.toBeNull();
    const note = root.querySelector(".block-settings-section__note")!;
    expect(
      slotted(note.querySelector(".block-settings-section__footer-content")!, "footer"),
    ).not.toBeNull();
    // No save label: no status lines, no buttons.
    expect(note.querySelector('[role="status"]')).toBeNull();
    expect(root.querySelector(".block-settings-section__buttons")).toBeNull();
  });

  it("says each status in a live region that is there from the start", () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state({
      title: "Profile",
      saveLabel: "Save",
      status: "idle" as "idle" | "dirty" | "saving" | "saved" | "error",
      statusMessages: { dirty: "Unsaved changes", saved: "Saved", error: "Couldn't save" },
    });
    app = mount(SettingsSection, { target, props });
    flushSync();
    const root = target.firstElementChild!;
    const polite = root.querySelector('[role="status"]')!;
    const alert = root.querySelector('[role="alert"]')!;
    expect(polite.textContent).toBe("");
    expect(alert.textContent).toBe("");
    props.status = "dirty";
    flushSync();
    expect(polite.textContent).toBe("Unsaved changes");
    props.status = "error";
    flushSync();
    expect(alert.textContent).toBe("Couldn't save");
    expect(polite.textContent).toBe("");
    expect(root.querySelector('[role="status"]')).toBe(polite);
  });

  it("disables and loads its buttons by status, and reports save and reset", () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const onSettingsSave = vi.fn();
    const onSettingsReset = vi.fn();
    const props = $state({
      title: "Profile",
      saveLabel: "Save",
      resetLabel: "Reset",
      status: "idle" as "idle" | "dirty" | "saving",
      onSettingsSave,
      onSettingsReset,
    });
    app = mount(SettingsSection, { target, props });
    flushSync();
    const root = target.firstElementChild!;
    const [reset, save] = all(
      root,
      ".block-settings-section__buttons button",
    ) as HTMLButtonElement[];
    expect(text(reset)).toBe("Reset");
    expect(save!.getAttribute("type")).toBe("button");
    expect(save!.disabled).toBe(true);
    expect(reset!.disabled).toBe(true);
    props.status = "dirty";
    flushSync();
    expect(save!.disabled).toBe(false);
    press(save!);
    press(reset!);
    expect(onSettingsSave).toHaveBeenCalledTimes(1);
    expect(onSettingsReset).toHaveBeenCalledTimes(1);
    props.status = "saving";
    flushSync();
    expect(save!.hasAttribute("data-loading")).toBe(true);
    expect(reset!.disabled).toBe(true);
  });

  it("wraps the controls and footer in a form when asked, so Enter saves", () => {
    const onSettingsSave = vi.fn();
    const root = render(SettingsSection, {
      title: "Profile",
      saveLabel: "Save",
      status: "dirty",
      form: true,
      children: slot("children"),
      onSettingsSave,
    });
    const form = root.querySelector("form.block-settings-section__main")!;
    expect((form as HTMLFormElement).noValidate).toBe(true);
    expect(form.querySelector('button[type="submit"]')).not.toBeNull();
    submitForm(root);
    expect(onSettingsSave).toHaveBeenCalledTimes(1);
  });

  it("gives a danger section its action and no save footer", () => {
    const root = render(SettingsSection, {
      title: "Delete workspace",
      variant: "danger",
      saveLabel: "Save",
      actions: slot("actions"),
    });
    expect(root.querySelector(".block-settings-section__footer")).toBeNull();
    expect(slotted(root, "actions")).not.toBeNull();
  });

  it("swaps its host and keeps the caller's props and its own name", () => {
    const root = render(SettingsSection, {
      title: "Profile",
      as: "div",
      class: "mine",
      "aria-label": "Profile settings",
      "data-x": "1",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-x")).toBe("1");
    expect(root.getAttribute("aria-label")).toBe("Profile settings");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── BillingOverview ─────────────────────────────────────────────────────────

const PLAN: BillingPlan = { name: "Team", price: "$48", period: "per month" };
const FULL_PLAN: BillingPlan = {
  ...PLAN,
  description: "Renews on 1 May 2026.",
  badge: "Active",
  badgeTone: "success",
  features: ["10 seats", "50 GB of storage"],
};
const USAGE: BillingUsageMeter[] = [
  { label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" },
  {
    label: "Storage",
    value: 31,
    max: 50,
    valueLabel: "31 of 50 GB",
    description: "Resets on 1 May.",
  },
];
const CARD = { label: "Visa ending 4242", detail: "Expires 08/27" };
const UPCOMING: BillingUpcoming = {
  title: "Next invoice",
  rows: [
    { label: "Team plan", value: "$48.00" },
    { label: "2 extra seats", value: "$16.00" },
  ],
  total: { label: "Due 1 May", value: "$64.00" },
  note: "Taken from the card above.",
};

describe("BillingOverview", () => {
  it("is a section with no padding and a full width, named by its title", () => {
    const root = render(BillingOverview, { title: "Billing", plan: PLAN });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toContain("block-section--padding-none");
    expect(root.className).toContain("block-billing-overview");
    expect(root.querySelector(".block-container--full")).not.toBeNull();
    expectNamedByTitle(root, "Billing", 2);
    for (const absent of [
      ".block-billing-overview__usage",
      ".block-billing-overview__payment",
      ".block-billing-overview__invoices",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("draws the plan: its name a heading under the title, a badge, a price and its features", () => {
    const root = render(BillingOverview, {
      title: "Billing",
      plan: FULL_PLAN,
      planActions: slot("planActions"),
    });
    const plan = root.querySelector(".block-billing-overview__plan")!;
    expect(plan.querySelector("h3")!.textContent).toContain("Team");
    expect(text(plan)).toContain("Active");
    expect(text(plan)).toContain("$48");
    expect(text(plan)).toContain("per month");
    expect(all(plan, "li").map(text)).toEqual(["10 seats", "50 GB of storage"]);
    expect(slotted(plan, "planActions")).not.toBeNull();
  });

  it("names each meter by its label, beside its figure in words, and draws no card for none", () => {
    const root = render(BillingOverview, {
      title: "Billing",
      plan: PLAN,
      usage: USAGE,
      usageTitle: "Usage",
    });
    const usage = root.querySelector(".block-billing-overview__usage")!;
    expect(text(usage)).toContain("8 of 10 seats");
    expect(text(usage)).toContain("Resets on 1 May.");
    const meters = all(usage, '[role="meter"], [role="progressbar"]');
    expect(meters.length).toBe(2);
    unmount(app!);
    app = undefined;
    const none = render(BillingOverview, { title: "Billing", plan: PLAN, usage: [] });
    expect(none.querySelector(".block-billing-overview__usage")).toBeNull();
  });

  it("shows the payment method as text and the next invoice as rows, never a field", () => {
    const root = render(BillingOverview, {
      title: "Billing",
      plan: PLAN,
      paymentMethod: CARD,
      paymentActions: slot("paymentActions"),
      upcoming: UPCOMING,
      invoices: slot("invoices"),
      invoicesTitle: "Invoices",
      notice: slot("notice"),
    });
    expect(root.querySelector("input, select, textarea")).toBeNull();
    expect(text(root)).toContain("Visa ending 4242");
    expect(text(root)).toContain("$64.00");
    expect(slotted(root, "paymentActions")).not.toBeNull();
    expect(slotted(root, "invoices")).not.toBeNull();
    expect(slotted(root, "notice")).not.toBeNull();
    expect(text(root)).toContain("Invoices");
  });

  it("steps its cards' headings under a deeper title, and never past h6", () => {
    const root = render(BillingOverview, { title: "Billing", plan: PLAN, headingLevel: 6 });
    expect(root.querySelector(".block-billing-overview__plan h6")).not.toBeNull();
  });

  it("swaps its host and keeps the caller's class, attributes and name", () => {
    const root = render(BillingOverview, {
      title: "Billing",
      plan: PLAN,
      as: "div",
      class: "mine",
      tone: "inverse",
      "aria-label": "Plan and payment",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.getAttribute("aria-label")).toBe("Plan and payment");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── ProfileHeader ───────────────────────────────────────────────────────────

const PROFILE: ProfileHeaderProfile = {
  name: "Rowan Hale",
  handle: "@rowan",
  description: "Design lead",
  bio: "Keeps the tokens honest.",
  badge: "Admin",
  details: [
    { label: "Lisbon", icon: "info" },
    { label: "Joined 2021" },
    { label: "rowan.example", href: "#site" },
  ],
};
const STATS: ProfileHeaderStat[] = [
  { label: "Projects", value: "24" },
  { label: "Followers", value: "1,284", href: "#followers" },
];

describe("ProfileHeader", () => {
  it("is a plain header, its name the page's h1, with nothing it wasn't given", () => {
    const root = render(ProfileHeader, { profile: { name: "Rowan Hale" } });
    expect(root.className).toContain("block-profile-header");
    expect(root.className).toContain("block-profile-header--plain");
    expect(root.tagName).toBe("HEADER");
    expect(text(root.querySelector("h1.block-profile-header__name"))).toBe("Rowan Hale");
    // The avatar repeats the name, so a screen reader is spared it.
    expect(root.querySelector(".avatar")!.getAttribute("aria-hidden")).toBe("true");
    for (const absent of [
      ".block-profile-header__cover",
      ".block-profile-header__bio",
      ".block-profile-header__details",
      ".block-profile-header__stats",
      ".block-profile-header__actions",
      ".block-profile-header__tabs",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("takes a heading level and draws the profile's details, links and stats", () => {
    const onClick = vi.fn();
    const root = render(ProfileHeader, {
      profile: {
        ...PROFILE,
        details: [...PROFILE.details!, { label: "Call", href: "#call", onClick }],
      },
      headingLevel: 2,
      stats: STATS,
      statsLabel: "Activity",
      actions: slot("actions"),
      tabs: slot("tabs"),
    });
    expect(text(root.querySelector("h2"))).toBe("Rowan Hale");
    expect(text(root)).toContain("@rowan");
    expect(text(root.querySelector(".block-profile-header__bio"))).toBe("Keeps the tokens honest.");
    const details = all(root, ".block-profile-header__detail");
    expect(details.map(text)).toEqual(["Lisbon", "Joined 2021", "rowan.example", "Call"]);
    expect(details[2]!.querySelector("a")!.getAttribute("href")).toBe("#site");
    press(details[3]!.querySelector("a")!);
    expect(onClick).toHaveBeenCalledTimes(1);
    const stats = root.querySelector(".block-profile-header__stats")!;
    expect(stats.getAttribute("aria-label") ?? text(stats)).toContain("Activity");
    expect(stats.querySelector("dl, dt")).not.toBeNull();
    expect(stats.querySelector('a[href="#followers"]')).not.toBeNull();
    expect(
      slotted(root.querySelector(".block-profile-header__actions")!, "actions"),
    ).not.toBeNull();
    expect(slotted(root.querySelector(".block-profile-header__tabs")!, "tabs")).not.toBeNull();
  });

  it("draws a cover only in the cover layout", () => {
    const plain = render(ProfileHeader, { profile: { name: "R" }, cover: slot("cover") });
    expect(plain.querySelector(".block-profile-header__cover")).toBeNull();
    unmount(app!);
    app = undefined;
    const root = render(ProfileHeader, {
      profile: { name: "R" },
      layout: "cover",
      cover: slot("cover"),
    });
    expect(root.className).toContain("block-profile-header--cover");
    expect(slotted(root.querySelector(".block-profile-header__cover")!, "cover")).not.toBeNull();
  });

  it("routes detail and stat links through the `link` snippet", () => {
    const onLink = vi.fn();
    render(AppLinkOverride, { profile: PROFILE, stats: STATS, onLink });
    const header = target!.querySelector(".block-profile-header")!;
    const routed = all(header, "a[data-router]").map((a) => a.getAttribute("href"));
    expect(routed).toEqual(["#routed-site", "#routed-followers"]);
    press(header.querySelector("a[data-router]")!);
    expect(onLink).toHaveBeenCalledWith("#site");
  });

  it("names its alignment and tone, swaps its host and keeps the caller's props", () => {
    const root = render(ProfileHeader, {
      profile: { name: "R" },
      align: "center",
      tone: "inverse",
      as: "div",
      class: "mine",
      "aria-label": "Profile",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.className).toContain("block-profile-header--align-center");
    expect(root.className).toContain("block-profile-header--tone-inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Profile");
  });
});

// ── ResourcePage ────────────────────────────────────────────────────────────

const VIEWS: ResourcePageView[] = [
  { id: "all", label: "All", count: 12 },
  { id: "unpaid", label: "Unpaid", count: 3 },
  { id: "paid out", label: "Paid" },
];
const EDIT = {
  title: "Edit invoice",
  description: "Change its details.",
  submitLabel: "Save",
  cancelLabel: "Cancel",
};
const REMOVE = {
  title: "Delete invoice?",
  description: "It can't be undone.",
  confirmLabel: "Delete",
  cancelLabel: "Keep it",
};
const tabTrigger = (root: ParentNode, index: number) =>
  root.querySelector<HTMLElement>(`${part("tabs", "trigger")}[data-value="${index}"]`)!;
const dialogContent = () => document.querySelector<HTMLElement>(part("dialog", "content"));

describe("ResourcePage", () => {
  it("is a section with no padding and a full-width column, a heading and the table's region", () => {
    const root = render(ResourcePage, { title: "Invoices", table: slot("table") });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toContain("block-section--padding-none");
    expect(root.className).toContain("block-resource-page--ready");
    expect(root.querySelector(".block-container--full")).not.toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(text(root.querySelector("h1.page-header__title"))).toBe("Invoices");
    const region = root.querySelector("section.block-resource-page__region")!;
    expect(region.getAttribute("aria-label")).toBe("Invoices");
    expect(region.hasAttribute("aria-busy")).toBe(false);
    expect(slotted(region.querySelector(".block-resource-page__table")!, "table")).not.toBeNull();
    for (const absent of [
      ".block-resource-page__eyebrow",
      ".block-resource-page__views",
      ".block-resource-page__toolbar",
      ".block-resource-page__bulk",
      ".block-resource-page__footer",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("draws the eyebrow, description and actions at its heading level, and names its region by tableLabel", () => {
    const root = render(ResourcePage, {
      eyebrow: "Billing",
      title: "Invoices",
      description: "Every invoice.",
      actions: slot("actions"),
      headingLevel: 2,
      tableLabel: "Invoice list",
      table: slot("table"),
      footer: slot("footer"),
    });
    expect(text(root.querySelector(".block-resource-page__eyebrow"))).toBe("Billing");
    expect(text(root.querySelector("h2.page-header__title"))).toBe("Invoices");
    expect(text(root)).toContain("Every invoice.");
    expect(slotted(root.querySelector(".page-header__actions")!, "actions")).not.toBeNull();
    expect(root.querySelector(".block-resource-page__region")!.getAttribute("aria-label")).toBe(
      "Invoice list",
    );
    expect(slotted(root.querySelector(".block-resource-page__footer")!, "footer")).not.toBeNull();
  });

  it("draws the views as tabs in a named group, by position, and reports a chosen view's id", async () => {
    const onViewChange = vi.fn();
    const root = render(ResourcePage, {
      title: "Invoices",
      views: VIEWS,
      defaultView: "unpaid",
      viewsLabel: "Saved views",
      table: slot("table"),
      onViewChange,
    });
    const group = root.querySelector(".page-header__tabs .block-resource-page__views")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Saved views");
    expect(tabTrigger(root, 1).getAttribute("aria-selected")).toBe("true");
    press(tabTrigger(root, 2));
    await settle();
    expect(onViewChange.mock.calls).toEqual([["paid out"]]);
    expect(tabTrigger(root, 2).getAttribute("aria-selected")).toBe("true");
    press(tabTrigger(root, 2));
    await settle();
    expect(onViewChange).toHaveBeenCalledTimes(1);
  });

  it("draws no tabs for an empty list", () => {
    const root = render(ResourcePage, { title: "Invoices", views: [], table: slot("table") });
    expect(root.querySelector(".block-resource-page__views")).toBeNull();
  });

  it("draws the search before the tools, and reports the text", () => {
    const onQueryChange = vi.fn();
    const root = render(ResourcePage, {
      title: "Invoices",
      search: { placeholder: "Find…" },
      toolbar: slot("toolbar"),
      table: slot("table"),
      onQueryChange,
    });
    const toolbar = root.querySelector(".block-resource-page__toolbar")!;
    expect([...toolbar.children].map((c) => c.className)).toEqual([
      "block-resource-page__search",
      "block-resource-page__tools",
    ]);
    const input = toolbar.querySelector<HTMLInputElement>("input")!;
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.placeholder).toBe("Find…");
    type(input, "acme");
    expect(onQueryChange).toHaveBeenLastCalledWith("acme");
  });

  it("keeps an empty polite live region for a count of 0, and fills the bar once rows are selected", () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const onBulkClear = vi.fn();
    const props = $state({
      title: "Invoices",
      table: slot("table"),
      selectedCount: 0,
      bulkActions: slot("bulkActions"),
      clearSelectionLabel: "Clear",
      onBulkClear,
    });
    app = mount(ResourcePage, { target, props });
    flushSync();
    const root = target.firstElementChild!;
    const bar = root.querySelector(".block-resource-page__bulk")!;
    const count = bar.querySelector('[role="status"]')!;
    expect(bar.classList.contains("block-resource-page__bulk--active")).toBe(false);
    expect(count.textContent).toBe("");
    expect(slotted(bar, "bulkActions")).toBeNull();
    props.selectedCount = 2;
    flushSync();
    expect(bar.classList.contains("block-resource-page__bulk--active")).toBe(true);
    expect(text(count)).toBe("Selected: 2");
    expect(slotted(bar, "bulkActions")).not.toBeNull();
    press(bar.querySelector(".block-resource-page__clear")!);
    expect(onBulkClear).toHaveBeenCalledTimes(1);
  });

  it("draws a state's slot in place of the table, and leaves the table without one", () => {
    const busy = render(ResourcePage, {
      title: "I",
      table: slot("table"),
      state: "loading",
      loading: slot("loading"),
    });
    expect(busy.className).toContain("block-resource-page--loading");
    const region = busy.querySelector(".block-resource-page__region")!;
    expect(region.getAttribute("aria-busy")).toBe("true");
    expect(
      slotted(region.querySelector(".block-resource-page__state--loading")!, "loading"),
    ).not.toBeNull();
    expect(slotted(region, "table")).toBeNull();
    unmount(app!);
    app = undefined;
    const bare = render(ResourcePage, { title: "I", table: slot("table"), state: "empty" });
    expect(slotted(bare, "table")).not.toBeNull();
    expect(bare.querySelector(".block-resource-page__state")).toBeNull();
  });

  it("opens the edit sheet and the delete dialog from the page's button, and returns focus on close", async () => {
    render(AppBound, {
      range: {
        label: "Range",
        options: [
          { value: "7d", label: "7 days" },
          { value: "30d", label: "30 days" },
        ],
      },
      views: [
        { id: "all", label: "All" },
        { id: "unpaid", label: "Unpaid" },
      ],
    });
    const bound = (name: string) => target!.querySelector(`[data-bound="${name}"]`)!.textContent;
    expect(dialogContent()).toBeNull();
    const edit = target!.querySelector<HTMLButtonElement>('[data-open="edit"]')!;
    press(edit);
    await settle();
    const sheet = dialogContent()!;
    expect(sheet.classList.contains("block-resource-page__sheet")).toBe(true);
    expect(text(sheet.querySelector(".block-resource-page__sheet-head"))).toContain("Edit invoice");
    expect(sheet.querySelector('[data-slot="editContent"]')).not.toBeNull();
    const [cancel, save] = all(sheet, ".dialog__footer > button") as HTMLButtonElement[];
    expect(text(cancel)).toBe("Cancel");
    expect(text(save)).toBe("Save");
    press(cancel!);
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 50));
    flushSync();
    expect(bound("panel")).toBe("none");
    expect(dialogContent()).toBeNull();
    expect(document.activeElement).toBe(edit);

    const remove = target!.querySelector<HTMLButtonElement>('[data-open="delete"]')!;
    press(remove);
    await settle();
    const dialog = document.querySelector<HTMLElement>(part("dialog", "content"))!;
    expect(dialog.classList.contains("block-resource-page__confirm")).toBe(true);
    expect(dialog.getAttribute("role")).toBe("alertdialog");
    expect(text(dialog)).toContain("It can't be undone.");
  });

  it("reports a submit and stays open, and confirms a delete then asks to close", async () => {
    const onEditSubmit = vi.fn();
    const onRemoveConfirm = vi.fn();
    const onPanelChange = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state({
      title: "Invoices",
      table: slot("table"),
      edit: EDIT,
      remove: REMOVE,
      panel: "edit" as "none" | "edit" | "delete",
      onEditSubmit,
      onRemoveConfirm,
      onPanelChange,
    });
    app = mount(ResourcePage, { target, props });
    flushSync();
    await settle();
    const save = all(dialogContent()!, ".dialog__footer > button")[1]!;
    press(save);
    expect(onEditSubmit).toHaveBeenCalledTimes(1);
    expect(onPanelChange).not.toHaveBeenCalled();
    expect(dialogContent()).not.toBeNull();
    props.panel = "delete";
    flushSync();
    await settle();
    const confirm = all(dialogContent()!, ".dialog__footer > button")[1]!;
    expect(confirm.className).toContain("destructive");
    press(confirm);
    expect(onRemoveConfirm).toHaveBeenCalledTimes(1);
    expect(onPanelChange).toHaveBeenLastCalledWith("none");
  });

  it("renders no panel in server-like first render, and none for a panel it has no content for", async () => {
    const root = render(ResourcePage, {
      title: "I",
      table: slot("table"),
      defaultPanel: "delete",
      edit: EDIT,
    });
    await settle();
    expect(dialogContent()).toBeNull();
    expect(root).not.toBeNull();
  });

  it("follows bound view, query and panel both ways", async () => {
    render(AppBound, {
      range: {
        label: "Range",
        options: [
          { value: "7d", label: "7 days" },
          { value: "30d", label: "30 days" },
        ],
      },
      views: [
        { id: "all", label: "All" },
        { id: "unpaid", label: "Unpaid" },
      ],
    });
    const page = target!.querySelector<HTMLElement>(".block-resource-page")!;
    const bound = (name: string) => target!.querySelector(`[data-bound="${name}"]`)!.textContent;
    expect(tabTrigger(page, 1).getAttribute("aria-selected")).toBe("true");
    press(tabTrigger(page, 0));
    await settle();
    expect(bound("view")).toBe("all");
    expect(page.querySelector<HTMLInputElement>(".block-resource-page__search input")!.value).toBe(
      "acme",
    );
    type(page.querySelector<HTMLInputElement>(".block-resource-page__search input")!, "beta");
    expect(bound("query")).toBe("beta");
  });

  it("swaps its host and hands tone and class on", () => {
    const root = render(ResourcePage, {
      title: "I",
      table: slot("table"),
      as: "div",
      class: "mine",
      tone: "inverse",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
  });
});

// ── DashboardPanel ──────────────────────────────────────────────────────────

const RANGE: DashboardPanelRange = {
  label: "Period",
  options: [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "90d", label: "90 days" },
  ],
};
const PANEL_STATS: DashboardPanelStat[] = [
  { label: "Revenue", value: "$12k", change: "+8%", trend: "up", sentiment: "positive" },
  { label: "Churn", value: "2%", change: "+1%", trend: "up", sentiment: "negative" },
  { label: "Seats", value: "48" },
];
const segment = (root: ParentNode, value: string) =>
  root.querySelector<HTMLElement>(`${part("segment-group", "item")}[id$=":radio:${value}"]`)!;

describe("DashboardPanel", () => {
  it("is a section named by its title, holding a card, with nothing it wasn't given", () => {
    const root = render(DashboardPanel, { title: "Revenue" });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toContain("block-dashboard-panel--ready");
    expect(root.className).toContain("block-dashboard-panel--padding-md");
    expect(root.firstElementChild!.className).toContain("block-dashboard-panel__card");
    expectNamedByHeading(root, ".block-dashboard-panel__title", "Revenue", 3);
    const body = root.querySelector(".block-dashboard-panel__body")!;
    expect(body.hasAttribute("aria-busy")).toBe(false);
    for (const absent of [
      ".block-dashboard-panel__description",
      ".block-dashboard-panel__controls",
      ".block-dashboard-panel__stats",
      ".block-dashboard-panel__footer",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("draws its header, stats, body and footer in that order", () => {
    const root = render(DashboardPanel, {
      title: "Revenue",
      description: "Last period",
      headingLevel: 2,
      actions: slot("actions"),
      stats: PANEL_STATS,
      children: slot("children"),
      footer: slot("footer"),
    });
    expect([...root.firstElementChild!.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-dashboard-panel__header",
      "block-dashboard-panel__stats",
      "block-dashboard-panel__body",
      "block-dashboard-panel__footer",
    ]);
    expectNamedByHeading(root, ".block-dashboard-panel__title", "Revenue", 2);
    expect(
      slotted(root.querySelector(".block-dashboard-panel__actions")!, "actions"),
    ).not.toBeNull();
    expect(all(root, ".block-dashboard-panel__stat .stat")).toHaveLength(3);
    // A change is said in a hidden word, never by colour alone.
    expect(text(root.querySelector(".block-dashboard-panel__stat"))).toContain("Up");
  });

  it("reads a change in the caller's words", () => {
    const root = render(DashboardPanel, {
      title: "R",
      stats: PANEL_STATS,
      changeLabels: { up: "Rose" },
    });
    expect(text(root.querySelector(".block-dashboard-panel__stat"))).toContain("Rose");
  });

  it("draws the range as a named segmented control, the first chosen, and reports each change once", async () => {
    const onRangeChange = vi.fn();
    const root = render(DashboardPanel, { title: "R", range: RANGE, onRangeChange });
    const group = root.querySelector(
      `.block-dashboard-panel__range ${part("segment-group", "root")}`,
    )!;
    expect(group.getAttribute("aria-label")).toBe("Period");
    expect(segment(root, "7d").getAttribute("data-state")).toBe("checked");
    press(segment(root, "30d"));
    await settle();
    expect(onRangeChange.mock.calls).toEqual([["30d"]]);
    expect(segment(root, "30d").getAttribute("data-state")).toBe("checked");
  });

  it("draws no control for a range with nothing to choose from", () => {
    const root = render(DashboardPanel, { title: "R", range: { label: "Period", options: [] } });
    expect(root.querySelector(".block-dashboard-panel__controls")).toBeNull();
  });

  it("follows a bound range both ways", async () => {
    render(AppBound, { range: RANGE, views: VIEWS });
    const panel = target!.querySelector<HTMLElement>(".block-dashboard-panel")!;
    const bound = () => target!.querySelector('[data-bound="rangeValue"]')!.textContent;
    expect(segment(panel, "30d").getAttribute("data-state")).toBe("checked");
    press(segment(panel, "90d"));
    await settle();
    expect(bound()).toBe("90d");
    press(target!.querySelector('[data-set="rangeValue"]')!);
    await settle();
    expect(segment(panel, "7d").getAttribute("data-state")).toBe("checked");
  });

  it("folds the range into a ghost select named by its label", () => {
    const root = render(DashboardPanel, {
      title: "R",
      range: RANGE,
      rangeControl: "select",
      defaultRangeValue: "90d",
    });
    const select = root.querySelector(`.block-dashboard-panel__range ${part("select", "root")}`)!;
    expect(select).not.toBeNull();
    expect(text(root.querySelector(part("select", "label")))).toBe("Period");
    expect(text(root.querySelector(part("select", "trigger")))).toContain("90 days");
  });

  it("marks the body busy while loading, with a skeleton in place of the children", () => {
    const root = render(DashboardPanel, {
      title: "R",
      state: "loading",
      children: slot("children"),
    });
    const body = root.querySelector(".block-dashboard-panel__body")!;
    expect(body.getAttribute("aria-busy")).toBe("true");
    expect(slotted(body, "children")).toBeNull();
    expect(body.querySelector(".skeleton")).not.toBeNull();
    unmount(app!);
    app = undefined;
    const own = render(DashboardPanel, { title: "R", state: "loading", loading: slot("loading") });
    expect(slotted(own, "loading")).not.toBeNull();
    expect(own.querySelector(".skeleton")).toBeNull();
  });

  it("draws the empty and error slots in place of the children, and nothing without one", () => {
    for (const state of ["empty", "error"] as const) {
      const root = render(DashboardPanel, {
        title: "R",
        state,
        children: slot("children"),
        empty: slot("empty"),
        error: slot("error"),
      });
      const body = root.querySelector(".block-dashboard-panel__body")!;
      expect(slotted(body, state)).not.toBeNull();
      expect(body.children).toHaveLength(1);
      unmount(app!);
      app = undefined;
    }
    const bare = render(DashboardPanel, { title: "R", state: "error", children: slot("children") });
    expect(bare.querySelector(".block-dashboard-panel__body")!.children).toHaveLength(0);
  });

  it("drops the body's padding, swaps its host and keeps the caller's props", () => {
    const root = render(DashboardPanel, {
      title: "R",
      padding: "none",
      as: "article",
      class: "mine",
      "aria-label": "Revenue panel",
    } as never);
    expect(root.tagName).toBe("ARTICLE");
    expect(root.className).toContain("block-dashboard-panel--padding-none");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── ServiceStatus ───────────────────────────────────────────────────────────

const LABELS: Record<ServiceStatusState, string> = {
  operational: "Operational",
  maintenance: "Maintenance",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
};
const uptimeTick = (state: ServiceStatusState | "no-data", day: number) => ({
  state,
  label: `${day} May: ${state}`,
});
const SERVICES: ServiceStatusService[] = [
  {
    id: "api",
    name: "API",
    description: "REST and GraphQL",
    state: "operational",
    uptime: "99.98% uptime",
    ticks: [
      uptimeTick("operational", 1),
      uptimeTick("degraded", 2),
      uptimeTick("no-data", 3),
      uptimeTick("operational", 4),
    ],
  },
  { id: "web", name: "Dashboard", state: "degraded" },
];
const INCIDENT: ServiceStatusIncident = {
  id: "i1",
  title: "Slow API",
  state: "degraded",
  status: "Monitoring",
  services: ["API", "Webhooks"],
  updates: [
    {
      date: "2 May, 10:00",
      dateTime: "2026-05-02T10:00",
      status: "Monitoring",
      text: "A fix is out.",
    },
    { date: "2 May, 09:00", status: "Investigating", text: "Looking into it." },
  ],
};
const ticksOf = (root: ParentNode) =>
  all(
    root,
    ".block-service-status__service:first-child .block-service-status__tick",
  ) as HTMLButtonElement[];

describe("ServiceStatus", () => {
  it("is a padded section with the services as a list, and nothing it wasn't given", () => {
    const root = render(ServiceStatus, {
      services: SERVICES,
      stateLabels: LABELS,
      "aria-label": "Status",
    } as never);
    expect(root.className).toContain("block-section--padding-md");
    expect(root.className).toContain("block-service-status");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
    expect(all(root, ".block-service-status__service")).toHaveLength(2);
    for (const absent of [
      ".block-service-status__overall",
      ".block-service-status__group--incidents",
      ".block-service-status__group--maintenance",
      ".block-service-status__footer",
    ]) {
      expect(root.querySelector(absent)).toBeNull();
    }
  });

  it("names the section by its title and steps the group titles one level under it", () => {
    const root = render(ServiceStatus, {
      title: "System status",
      services: SERVICES,
      servicesTitle: "Services",
      stateLabels: LABELS,
      incidents: [INCIDENT],
      incidentsTitle: "Incidents",
    });
    expectNamedByTitle(root, "System status", 2);
    expect(text(root.querySelector("h3.block-service-status__group-title"))).toBe("Services");
    expect(text(root.querySelector("h4.block-service-status__incident-title"))).toBe("Slow API");
  });

  it("draws the banner in its state's tone, with an icon, the words and a time", () => {
    const root = render(ServiceStatus, {
      title: "Status",
      services: SERVICES,
      stateLabels: LABELS,
      overall: {
        state: "major-outage",
        title: "Down",
        description: "We're on it.",
        updated: "Now",
        updatedDateTime: "2026-05-02",
      },
    });
    const overall = root.querySelector(".block-service-status__overall")!;
    expect(overall.className).toContain("block-service-status__overall--error");
    expect(overall.querySelector(".block-service-status__overall-icon")).not.toBeNull();
    expect(text(overall.querySelector(".block-service-status__overall-title"))).toBe("Down");
    expect(overall.querySelector("time")!.getAttribute("datetime")).toBe("2026-05-02");
  });

  it("re-exports worstServiceState", () => {
    expect(worstServiceState(SERVICES)).toBe("degraded");
  });

  it("says a service's state in words, and lists its history oldest first, the newest the tab stop", () => {
    const root = render(ServiceStatus, { title: "S", services: SERVICES, stateLabels: LABELS });
    expect(text(root.querySelector(".block-service-status__service .tag"))).toBe("Operational");
    const list = root.querySelector("ol.block-service-status__ticks")!;
    expect(list.getAttribute("aria-label")).toBe("API");
    const ticks = ticksOf(root);
    expect(ticks.map((t) => t.getAttribute("aria-label"))).toEqual(
      SERVICES[0]!.ticks!.map((t) => t.label),
    );
    expect(ticks.map((t) => t.tabIndex)).toEqual([-1, -1, -1, 0]);
    expect(text(root.querySelector(".block-service-status__uptime"))).toBe("99.98% uptime");
    // The service with no ticks has no row.
    expect(all(root, "ol.block-service-status__ticks")).toHaveLength(1);
  });

  it("moves between ticks with the arrow keys, Home and End, leaving one before arriving at the next", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const root = render(ServiceStatus, { title: "S", services: SERVICES, stateLabels: LABELS });
    const ticks = ticksOf(root);
    const list = root.querySelector("ol.block-service-status__ticks")!;
    ticks[3]!.focus();
    flushSync();
    key(ticks[3]!, "ArrowLeft");
    // Left, and not yet arrived.
    expect(document.activeElement).not.toBe(ticks[3]);
    expect(ticks.map((t) => t.tabIndex)).toEqual([-1, -1, 0, -1]);
    vi.advanceTimersByTime(1);
    flushSync();
    expect(document.activeElement).toBe(ticks[2]);
    key(ticks[2]!, "Home");
    vi.advanceTimersByTime(1);
    flushSync();
    expect(document.activeElement).toBe(ticks[0]);
    // At an end, the key is left alone.
    const event = new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      bubbles: true,
      cancelable: true,
    });
    ticks[0]!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    key(ticks[0]!, "End");
    vi.advanceTimersByTime(1);
    flushSync();
    expect(document.activeElement).toBe(ticks[3]);
    // A modified key is the browser's.
    const modified = new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    ticks[3]!.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    void list;
  });

  it("follows a tick that takes focus, and goes back to the newest when focus leaves", () => {
    const root = render(ServiceStatus, { title: "S", services: SERVICES, stateLabels: LABELS });
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    const ticks = ticksOf(root);
    ticks[1]!.focus();
    flushSync();
    expect(ticks.map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1]);
    outside.focus();
    flushSync();
    expect(ticks.map((t) => t.tabIndex)).toEqual([-1, -1, -1, 0]);
  });

  it("puts a word beside each colour the ticks use, best first, no data last, and only when asked", () => {
    const root = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      noDataLabel: "No data",
    });
    const legend = all(root, ".block-service-status__legend-item");
    expect(legend.map(text)).toEqual(["Operational", "Degraded", "No data"]);
    expect(legend[0]!.querySelector("span")!.getAttribute("aria-hidden")).toBe("true");
    unmount(app!);
    app = undefined;
    const without = render(ServiceStatus, { title: "S", services: SERVICES, stateLabels: LABELS });
    expect(all(without, ".block-service-status__legend-item").map(text)).toEqual([
      "Operational",
      "Degraded",
    ]);
    unmount(app!);
    app = undefined;
    const off = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      legend: false,
    });
    expect(off.querySelector(".block-service-status__legend")).toBeNull();
  });

  it("draws an incident as an article with Timeline's entries, newest first", () => {
    const root = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      incidents: [INCIDENT],
    });
    const incident = root.querySelector("article.block-service-status__incident")!;
    expect(all(incident, ".tag").map(text)).toEqual(["Degraded", "Monitoring"]);
    expect(text(incident.querySelector(".block-service-status__incident-services"))).toBe(
      "API, Webhooks",
    );
    const entries = all(incident, "ol.block-timeline__list > li.block-timeline__entry");
    expect(entries.map((e) => text(e.querySelector(".block-timeline__title")))).toEqual([
      "Monitoring",
      "Investigating",
    ]);
    expect(entries[0]!.querySelector("time")!.getAttribute("datetime")).toBe("2026-05-02T10:00");
    expect(entries[1]!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
  });

  it("says there are none in the page's words, or draws no group; maintenance after, the footer last", () => {
    const root = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      incidents: [],
      noIncidents: slot("noIncidents"),
      maintenance: [{ ...INCIDENT, id: "m1", title: "Upgrade", state: "maintenance" }],
      maintenanceTitle: "Maintenance",
      footer: slot("footer"),
    });
    const layout = root.querySelector(".block-service-status__layout")!;
    expect([...layout.children].map((c) => c.className.split(" ").at(-1))).toEqual(
      [
        "section-header",
        "block-service-status__group--services",
        "block-service-status__group--incidents",
        "block-service-status__group--maintenance",
        "block-service-status__footer",
      ].map((name) =>
        name === "section-header" ? layout.children[0]!.className.split(" ").at(-1) : name,
      ),
    );
    expect(
      slotted(root.querySelector(".block-service-status__empty")!, "noIncidents"),
    ).not.toBeNull();
    unmount(app!);
    app = undefined;
    const none = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      incidents: [],
    });
    expect(none.querySelector(".block-service-status__group--incidents")).toBeNull();
  });

  it("swaps its host, takes class and hands the section props on", () => {
    const root = render(ServiceStatus, {
      title: "S",
      services: SERVICES,
      stateLabels: LABELS,
      as: "div",
      class: "mine",
      tone: "inverse",
      width: "md",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.querySelector(".block-container--md")).not.toBeNull();
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const SLOT = (name: string): Spec => ({ html: `<p data-slot="${name}">${name}</p>` });
  const CASES: {
    name: string;
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      name: "AuthForm",
      block: "AuthForm",
      component: AuthForm,
      props: {
        mode: "sign-up",
        title: "Create an account",
        labels: { name: "Name", email: "Email", password: "Password" },
        submitLabel: "Create",
        values: { name: "Rowan", email: "a@b.co", password: "secret" },
        passwordStrength: { score: 3, label: "Good" },
        footerLink: { text: "Have one?", link: { label: "Sign in", href: "#in" } },
        providersLabel: "or",
      },
      snippets: { providers: SLOT("providers"), terms: SLOT("terms"), logo: SLOT("logo") },
    },
    {
      name: "AuthForm, verify",
      block: "AuthForm",
      component: AuthForm,
      props: {
        mode: "verify",
        title: "Check your email",
        labels: { code: "Code" },
        submitLabel: "Verify",
        defaultValues: { code: "123456" },
        resend: { label: "Resend", note: "Wait a minute." },
      },
    },
    {
      name: "SettingsSection",
      block: "SettingsSection",
      component: SettingsSection,
      props: {
        title: "Profile",
        description: "How others see you.",
        variant: "card",
        saveLabel: "Save",
        resetLabel: "Reset",
        status: "dirty",
        statusMessages: { dirty: "Unsaved changes" },
        form: true,
      },
      snippets: { children: SLOT("children"), footer: SLOT("footer"), actions: SLOT("actions") },
    },
    {
      name: "BillingOverview",
      block: "BillingOverview",
      component: BillingOverview,
      props: {
        title: "Billing",
        plan: FULL_PLAN,
        usage: USAGE,
        usageTitle: "Usage",
        paymentMethod: CARD,
        upcoming: UPCOMING,
        invoicesTitle: "Invoices",
      },
      snippets: { planActions: SLOT("planActions"), invoices: SLOT("invoices") },
    },
    {
      name: "ProfileHeader",
      block: "ProfileHeader",
      component: ProfileHeader,
      props: { profile: PROFILE, stats: STATS, layout: "cover" },
      snippets: { cover: SLOT("cover"), actions: SLOT("actions"), tabs: SLOT("tabs") },
    },
    {
      name: "ResourcePage",
      block: "ResourcePage",
      component: ResourcePage,
      props: {
        title: "Invoices",
        views: VIEWS,
        search: { label: "Search invoices" },
        selectedCount: 0,
        clearSelectionLabel: "Clear",
        defaultPanel: "edit",
        edit: EDIT,
      },
      snippets: {
        table: SLOT("table"),
        toolbar: SLOT("toolbar"),
        editContent: SLOT("editContent"),
      },
    },
    {
      name: "DashboardPanel",
      block: "DashboardPanel",
      component: DashboardPanel,
      props: { title: "Revenue", range: RANGE, stats: PANEL_STATS, defaultRangeValue: "30d" },
      snippets: { children: SLOT("children"), footer: SLOT("footer") },
    },
    {
      name: "DashboardPanel, select",
      block: "DashboardPanel",
      component: DashboardPanel,
      props: { title: "Revenue", range: RANGE, rangeControl: "select", state: "loading" },
    },
    {
      name: "ServiceStatus",
      block: "ServiceStatus",
      component: ServiceStatus,
      props: {
        title: "Status",
        services: SERVICES,
        stateLabels: LABELS,
        noDataLabel: "No data",
        overall: { state: "degraded", title: "Some systems are slow" },
        incidents: [INCIDENT],
      },
      snippets: { footer: SLOT("footer") },
    },
  ];
  const ROOT =
    ".block-section, .block-settings-section, .block-profile-header, .block-dashboard-panel";

  let bodies: string[] = [];
  beforeAll(() => {
    const json = execFileSync(
      process.execPath,
      [
        "src/lib/ssr-render.fixture.mjs",
        JSON.stringify(CASES.map(({ component: _c, name: _n, ...rest }) => rest)),
      ],
      { cwd: process.cwd(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    bodies = JSON.parse(json);
  }, 120_000);

  const body = (name: string) => bodies[CASES.findIndex((entry) => entry.name === name)]!;

  const clientSnippets = (snippets: Record<string, Spec> = {}) =>
    Object.fromEntries(
      Object.entries(snippets).map(([name, spec]) => [
        name,
        createRawSnippet((item: () => Record<string, unknown>) => ({
          render: () => ("html" in spec ? spec.html : `<i>${item()[spec.field]}</i>`),
        })),
      ]),
    );

  /**
   * Markup less what zag rewrites once its machine starts: inline styles (a
   * measured indicator's variables) and the `data-ssr` flag it drops. A
   * password field's value is the one thing the block fills after mount.
   */
  const normalized = (html: string) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = strip(html);
    for (const el of scratch.querySelectorAll("[style], [data-ssr]")) {
      el.removeAttribute("style");
      el.removeAttribute("data-ssr");
    }
    return scratch.innerHTML;
  };

  /** Hydrates a case's server markup, failing on any warning but a missing icon set. */
  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const { component, props, snippets } = CASES.find((entry) => entry.name === name)!;
    target = document.createElement("div");
    target.innerHTML = body(name);
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.querySelector<HTMLElement>(ROOT);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(component, {
        target,
        props: { ...props, ...clientSnippets(snippets), ...extra },
      });
      flushSync();
      await settle();
      const unregistered = /no icon set registered/;
      expect(warn.mock.calls.map(String).filter((call) => !unregistered.test(call))).toEqual([]);
      expect(error.mock.calls.map(String)).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    // Adopted, not rebuilt.
    expect(target.querySelector(ROOT)).toBe(root);
    return { root: root!, before };
  }

  it.each(CASES.filter((entry) => entry.name !== "ResourcePage").map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      expect(normalized(target!.innerHTML)).toBe(normalized(before));
    },
  );

  it("never writes a password or a code into server markup, and shows a bound password once mounted", async () => {
    expect(body("AuthForm")).not.toContain("secret");
    expect(body("AuthForm, verify")).not.toContain("123456");
    expect(body("AuthForm")).toContain('value="a@b.co"');
    const { root } = await hydrated("AuthForm");
    expect(control(root, "password").value).toBe("secret");
  });

  it("renders on the server what only a change fills or opens as empty or absent", () => {
    // Live regions start empty.
    expect(body("ResourcePage")).toMatch(
      /<p class="block-resource-page__count text-emphasis-body-medium" role="status"><\/p>/,
    );
    // A panel that starts open is not in the server's markup.
    expect(body("ResourcePage")).not.toContain("block-resource-page__sheet");
    expect(body("ResourcePage")).not.toContain("editContent");
  });

  it("opens a ResourcePage panel that starts open once hydrated", async () => {
    await hydrated("ResourcePage");
    await settle();
    expect(dialogContent()?.classList.contains("block-resource-page__sheet")).toBe(true);
  });

  it("is interactive once hydrated", async () => {
    const onRangeChange = vi.fn();
    const panel = await hydrated("DashboardPanel", { onRangeChange });
    press(segment(panel.root, "90d"));
    await settle();
    expect(onRangeChange.mock.calls).toEqual([["90d"]]);
  });
});
