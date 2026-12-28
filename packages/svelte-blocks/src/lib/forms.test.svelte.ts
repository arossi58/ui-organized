// Wave 2's forms and pages (Contact and ContactDialog, Locations, Wizard,
// CookieConsent, StatusPage and Reviews) in jsdom. Each imports the library's
// components, which a jsdom suite can't server-render (BLOCKS.md, "Ports"), so
// the hydration check renders them on the server in a child Node process
// (ssr-render.fixture.mjs, through Vite's ssrLoadModule) and hydrates that.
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
  Contact,
  ContactDialog,
  CookieConsent,
  Locations,
  Reviews,
  StatusPage,
  Wizard,
} from "./index.js";
import FormsBound from "./FormsBound.fixture.svelte";
import FormsLinkOverride from "./FormsLinkOverride.fixture.svelte";
import StubIcon from "./StubIcon.fixture.svelte";
import type {
  BlockContactSubmission,
  ConsentCategory,
  ContactField,
  ContactMethod,
  ContactTopics,
  Location,
  Review,
  ReviewSummary,
  StatusPageAction,
  WizardStep,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; SegmentedControl and
  // Select measure with one as they mount.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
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

/** A frame and a task: what `returnGalleryFocus` waits before it moves focus. */
async function afterFocusReturns() {
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  await new Promise((resolve) => setTimeout(resolve, 5));
  flushSync();
}

/** Presses as a pointer does: focus, then click. */
function press(el: Element | null | undefined) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function key(el: Element, name: string) {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  flushSync();
  return event;
}

function type(input: Element | null | undefined, value: string) {
  (input as HTMLInputElement).value = value;
  input!.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

function submit(root: ParentNode) {
  const form = root.querySelector("form")!;
  const event = new Event("submit", { bubbles: true, cancelable: true });
  form.dispatchEvent(event);
  flushSync();
  return event;
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  document.documentElement.removeAttribute("dir");
  vi.useRealTimers();
  vi.unstubAllGlobals();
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
const classes = (el: Element | null | undefined) => [...(el?.classList ?? [])].sort();
const childClasses = (el: Element | null | undefined) =>
  [...(el?.children ?? [])].map((child) => child.className.split(" ")[0]);
/** Called once, with exactly these arguments. */
function expectCalledOnceWith(fn: { mock: { calls: unknown[][] } }, ...args: unknown[]) {
  expect(fn.mock.calls).toEqual([args]);
}
const dialog = () => document.querySelector<HTMLElement>(part("dialog", "content"));

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function expectNamedByTitle(root: Element, title: string, level = 2) {
  const span = root.querySelector(`.section-header--lg h${level}.section-header__title > span`)!;
  expect(span.textContent).toBe(title);
  expect(span.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

/** No header, and no name of the block's own. */
function expectUntitled(root: Element) {
  expect(root.querySelector(".section-header")).toBeNull();
  expect(root.hasAttribute("aria-labelledby")).toBe(false);
}

// ── Contact ─────────────────────────────────────────────────────────────────

const FIELDS: ContactField[] = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", required: true, width: "half" },
  {
    name: "message",
    label: "Message",
    type: "textarea",
    required: true,
    description: "A sentence or two.",
    placeholder: "How can we help?",
  },
];
const SIZE: ContactField = {
  name: "size",
  label: "Team size",
  type: "select",
  required: true,
  placeholder: "Choose one",
  options: [
    { value: "s", label: "1 to 10" },
    { value: "m", label: "11 to 50" },
  ],
};
const TOPICS: ContactTopics = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
    { value: "other", label: "Something else" },
  ],
};
const METHODS: ContactMethod[] = [
  {
    id: "email",
    icon: StubIcon,
    title: "Email",
    description: "We answer within a day.",
    action: { label: "hello@example.com", href: "#mail" },
  },
  { title: "Office", description: "12 Quay Street" },
];

const control = (root: ParentNode, name: string) =>
  root.querySelector<HTMLInputElement>(
    `[data-contact-field="${name}"] .field__control, [data-contact-field="${name}"] .select-field__trigger`,
  )!;
const fieldError = (root: ParentNode, name: string) =>
  text(root.querySelector(`[data-contact-field="${name}"] .field-error`));
const segment = (root: ParentNode, label: string) =>
  all(root, `${part("segment-group", "item")}`).find((el) => text(el) === label)!;
const checkedSegment = (root: ParentNode) =>
  text(root.querySelector(`${part("segment-group", "item")}[data-state="checked"]`));
function fill(root: ParentNode, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) type(control(root, name), value);
}
const VALID = { name: " Vinny Rossi ", email: "vinny@example.com", message: "Hello there" };

describe("Contact", () => {
  it("renders a titled section, the intro beside the form", () => {
    const root = render(Contact, {
      title: "Get in touch",
      description: "We read everything.",
      fields: FIELDS,
      methods: METHODS,
      submitLabel: "Send message",
    });
    expect(root.tagName).toBe("SECTION");
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-contact",
        "block-contact--split",
        "block-contact--align-start",
      ].sort(),
    );
    expectNamedByTitle(root, "Get in touch");
    expect(root.querySelector(".section-header--center")).toBeNull();
    const layout = root.querySelector(".block-section__inner > .block-contact__layout")!;
    expect(childClasses(layout)).toEqual(["block-contact__intro", "block-contact__panel"]);
    expect(childClasses(layout.firstElementChild)).toEqual([
      "section-header",
      "block-contact__methods",
    ]);
    const form = layout.querySelector(":scope > .block-contact__panel > form")!;
    expect(form.className).toBe("block-contact__form");
    expect(form.hasAttribute("novalidate")).toBe(true);
    // No alert, topics, trap, captcha or note unless asked for.
    expect(childClasses(form)).toEqual(["block-contact__fields", "block-contact__submit"]);
    const button = form.querySelector(".block-contact__submit > button.btn")!;
    expect(button.getAttribute("type")).toBe("submit");
    expect(text(button)).toBe("Send message");
    expect(button.classList.contains("btn--primary")).toBe(true);
  });

  it("draws each field with the library's control, labelled and described", () => {
    const root = render(Contact, {
      fields: [
        { ...FIELDS[0]!, defaultValue: "Vinny", placeholder: "Your name" },
        FIELDS[1]!,
        FIELDS[2]!,
        { ...SIZE, defaultValue: "m" },
        // A second field by a name already used is dropped.
        { name: "name", label: "Again" },
      ],
      submitLabel: "Send",
    });
    const cells = all(root, ".block-contact__fields > .block-contact__field");
    expect(cells.map((cell) => cell.getAttribute("data-contact-field"))).toEqual([
      "name",
      "email",
      "message",
      "size",
    ]);
    expect(cells.map((cell) => cell.classList.contains("block-contact__field--half"))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(cells[2]!.classList.contains("block-contact__field--full")).toBe(true);
    const name = control(root, "name");
    expect(name.tagName).toBe("INPUT");
    expect(name.type).toBe("text");
    expect(name.name).toBe("name");
    expect(name.value).toBe("Vinny");
    expect(name.required).toBe(true);
    expect(name.getAttribute("placeholder")).toBe("Your name");
    expect(name.getAttribute("autocomplete")).toBe("name");
    expect(text(cells[0]!.querySelector("label"))).toBe("Name");
    expect(control(root, "email").type).toBe("email");
    const message = control(root, "message");
    expect(message.tagName).toBe("TEXTAREA");
    expect(message.getAttribute("data-resize")).toBe("vertical");
    expect(text(cells[2]!.querySelector(".field__description"))).toBe("A sentence or two.");
    const select = control(root, "size");
    expect(select.tagName).toBe("BUTTON");
    expect(text(cells[3]!.querySelector(".select-field__value"))).toBe("11 to 50");
    expect(cells[3]!.querySelector("select")!.getAttribute("name")).toBe("size");
  });

  it("orders stacked and cards as they read, and centres their headings", () => {
    const stacked = render(Contact, {
      title: "Contact",
      layout: "stacked",
      fields: FIELDS,
      methods: METHODS,
      media: slot("media"),
    });
    expect(classes(stacked)).toEqual(
      expect.arrayContaining(["block-contact--stacked", "block-contact--align-center"]),
    );
    expect(stacked.querySelector(".section-header--center")).not.toBeNull();
    expect(childClasses(stacked.querySelector(".block-contact__layout"))).toEqual([
      "block-contact__intro",
      "block-contact__panel",
      "block-contact__methods",
    ]);
    // Media is split's alone.
    expect(stacked.querySelector(".block-contact__media, [data-slot='media']")).toBeNull();
    expect(stacked.querySelector(".card")).toBeNull();
    unmount(app!);
    target!.remove();

    const cards = render(Contact, {
      title: "Contact",
      layout: "cards",
      align: "start",
      fields: [],
      methods: METHODS,
    });
    expect(classes(cards)).toEqual(
      expect.arrayContaining(["block-contact--cards", "block-contact--align-start"]),
    );
    // No fields: no panel and no form.
    expect(childClasses(cards.querySelector(".block-contact__layout"))).toEqual([
      "block-contact__intro",
      "block-contact__methods",
    ]);
    expect(cards.querySelector("form")).toBeNull();
    const card = cards.querySelector(
      "li.block-contact__method > .card.card--padding-none.block-contact__card",
    )!;
    expect(childClasses(card)).toEqual(["featured-icon", "block-contact__method-text"]);
    expect(card.querySelector(".featured-icon--lg.block-contact__method-icon")).not.toBeNull();
  });

  it("lists the methods, each a heading under the title with its link", () => {
    const root = render(Contact, { title: "Contact", fields: FIELDS, methods: METHODS });
    const items = all(root, ".block-contact__intro > ul.block-contact__methods > li");
    expect(items.map((li) => li.className)).toEqual([
      "block-contact__method",
      "block-contact__method",
    ]);
    const [email, office] = items;
    expect(email!.querySelector(":scope > .featured-icon--md.block-contact__method-icon")).not.toBe(
      null,
    );
    const title = email!.querySelector(".block-contact__method-text > h3")!;
    expect(title.className).toBe("block-contact__method-title text-strong-body-large");
    expect(text(title)).toBe("Email");
    expect(text(email!.querySelector("p.block-contact__method-description"))).toBe(
      "We answer within a day.",
    );
    const link = email!.querySelector(".block-contact__method-action > a")!;
    expect(link.getAttribute("href")).toBe("#mail");
    expect(classes(link)).toEqual(expect.arrayContaining(["btn", "btn--link"]));
    expect(link.hasAttribute("data-block-link")).toBe(true);
    // No icon and no action: neither is drawn.
    expect(office!.querySelector(".featured-icon, .block-contact__method-action")).toBeNull();
  });

  it("is untitled without a title, with the methods' headings at the section's level, and takes media", () => {
    const root = render(Contact, {
      fields: FIELDS,
      methods: METHODS,
      headingLevel: 3,
      media: slot("media"),
    });
    expectUntitled(root);
    expect(root.querySelector(".block-contact__method-text > h3")).not.toBeNull();
    expect(childClasses(root.querySelector(".block-contact__intro"))).toEqual([
      "block-contact__methods",
      "block-contact__media",
    ]);
    expect(root.querySelector(".block-contact__media > [data-slot='media']")).not.toBeNull();
    unmount(app!);
    target!.remove();
    // Nothing for the intro: none.
    const bare = render(Contact, { fields: FIELDS });
    expect(childClasses(bare.querySelector(".block-contact__layout"))).toEqual([
      "block-contact__panel",
    ]);
    unmount(app!);
    target!.remove();
    const deep = render(Contact, {
      title: "Contact",
      headingLevel: 6,
      fields: [],
      methods: METHODS,
    });
    expectNamedByTitle(deep, "Contact", 6);
    expect(deep.querySelector(".block-contact__method-text > h6")).not.toBeNull();
  });

  it("shows what is wrong under each field, focuses the first, and submits nothing", () => {
    const onContactSubmit = vi.fn();
    const root = render(Contact, {
      fields: [...FIELDS, SIZE],
      submitLabel: "Send",
      onContactSubmit,
    });
    type(control(root, "name"), "Vinny");
    type(control(root, "email"), "not an address");
    const event = submit(root);
    expect(event.defaultPrevented).toBe(true);
    expect(onContactSubmit).not.toHaveBeenCalled();
    expect(fieldError(root, "name")).toBe("");
    expect(fieldError(root, "email")).toBe("Enter a valid email address.");
    expect(fieldError(root, "message")).toBe("This field is required.");
    expect(fieldError(root, "size")).toBe("This field is required.");
    expect(control(root, "email").getAttribute("aria-invalid")).toBe("true");
    // The error stands in for the help text.
    expect(root.querySelector('[data-contact-field="message"] .field__description')).toBeNull();
    expect(document.activeElement).toBe(control(root, "email"));
    // Changing a field takes its error away, and no other.
    type(control(root, "email"), "vinny@example.com");
    expect(fieldError(root, "email")).toBe("");
    expect(fieldError(root, "message")).toBe("This field is required.");
  });

  it("focuses a Select's trigger when it is the first invalid field, and uses the caller's messages", () => {
    const root = render(Contact, {
      fields: [SIZE, FIELDS[1]!],
      submitLabel: "Send",
      messages: { required: "Needed.", email: "Not an address." },
    });
    type(control(root, "email"), "nope");
    submit(root);
    expect(fieldError(root, "size")).toBe("Needed.");
    expect(fieldError(root, "email")).toBe("Not an address.");
    const trigger = control(root, "size");
    expect(trigger.classList.contains("select-field__trigger")).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it("hands over the trimmed values, the topic and the time on the page", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(1_000_000);
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const onTopicChange = vi.fn();
    const root = render(Contact, {
      fields: FIELDS,
      topics: TOPICS,
      defaultTopic: "support",
      submitLabel: "Send",
      onContactSubmit,
      onTopicChange,
    });
    const group = root.querySelector(`.block-contact__topics > ${part("segment-group", "root")}`)!;
    expect(group.getAttribute("aria-label")).toBe("What is this about?");
    expect(checkedSegment(root)).toBe("Support");
    press(
      segment(root, "Something else").querySelector("input") ?? segment(root, "Something else"),
    );
    expectCalledOnceWith(onTopicChange, "other");
    expect(checkedSegment(root)).toBe("Something else");
    fill(root, VALID);
    vi.setSystemTime(1_004_200);
    submit(root);
    expectCalledOnceWith(onContactSubmit, {
      values: {
        name: "Vinny Rossi",
        email: "vinny@example.com",
        message: "Hello there",
        topic: "other",
      },
      trapped: false,
      elapsedMs: 4200,
    });
  });

  it("falls back to the first topic for one it doesn't have, and draws none for no options", () => {
    const root = render(Contact, { fields: FIELDS, topics: TOPICS, topic: "nope" });
    expect(checkedSegment(root)).toBe("Sales");
    unmount(app!);
    target!.remove();
    const none = render(Contact, { fields: FIELDS, topics: { label: "Topic", options: [] } });
    expect(none.querySelector(".block-contact__topics")).toBeNull();
  });

  it("hides a honeypot from people, and reports a script that fills it", () => {
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const root = render(Contact, {
      fields: FIELDS,
      honeypot: "website",
      submitLabel: "Send",
      onContactSubmit,
    });
    const trap = root.querySelector<HTMLInputElement>(
      "form > .block-contact__trap[aria-hidden='true'] > input",
    )!;
    expect(trap.name).toBe("website");
    expect(trap.getAttribute("tabindex")).toBe("-1");
    expect(trap.getAttribute("autocomplete")).toBe("off");
    fill(root, VALID);
    submit(root);
    expect(onContactSubmit.mock.lastCall![0].trapped).toBe(false);
    trap.value = "https://spam.example";
    submit(root);
    expect(onContactSubmit.mock.lastCall![0].trapped).toBe(true);
    expect(onContactSubmit.mock.lastCall![0].values).not.toHaveProperty("website");
  });

  it("shows the caller's errors over its own, until the field changes", () => {
    const onContactSubmit = vi.fn();
    const props = $state({
      fields: FIELDS,
      submitLabel: "Send",
      errors: { email: "That address bounced." } as Record<string, string>,
      onContactSubmit,
    });
    const root = render(Contact, props);
    expect(fieldError(root, "email")).toBe("That address bounced.");
    // Over the block's own message for the same field. The caller's errors
    // don't stop a submit; the block's own do.
    fill(root, { name: "Vinny", message: "Hi" });
    submit(root);
    expect(onContactSubmit).not.toHaveBeenCalled();
    expect(fieldError(root, "email")).toBe("That address bounced.");
    type(control(root, "email"), "vinny@example.com");
    expect(fieldError(root, "email")).toBe("");
    submit(root);
    expect(onContactSubmit).toHaveBeenCalledOnce();
    // The same errors in a new object are not news; different ones are.
    props.errors = { email: "That address bounced." };
    flushSync();
    expect(fieldError(root, "email")).toBe("");
    props.errors = { email: "Still bouncing." };
    flushSync();
    expect(fieldError(root, "email")).toBe("Still bouncing.");
  });

  it("disables the form and loads the button while submitting", () => {
    const onContactSubmit = vi.fn();
    const root = render(Contact, {
      fields: [...FIELDS, { ...SIZE, defaultValue: "s" }],
      topics: TOPICS,
      status: "submitting",
      submitLabel: "Send",
      onContactSubmit,
    });
    for (const name of ["name", "email", "message", "size"]) {
      expect(control(root, name).disabled).toBe(true);
    }
    expect(root.querySelector(part("segment-group", "root"))!.hasAttribute("data-disabled")).toBe(
      true,
    );
    const button = root.querySelector(".block-contact__submit > button")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    submit(root);
    expect(onContactSubmit).not.toHaveBeenCalled();
    expect(root.querySelector(".field-error")).toBeNull();
  });

  it("resets and moves focus to the message when it succeeds", () => {
    const props = $state({
      fields: [{ ...FIELDS[0]!, defaultValue: "Vinny" }, FIELDS[1]!, FIELDS[2]!],
      topics: TOPICS,
      honeypot: "website",
      submitLabel: "Send",
      status: "idle" as "idle" | "success",
      successTitle: "Sent",
      successMessage: slot("successMessage"),
    });
    const root = render(Contact, props);
    expect(root.querySelector(".block-contact__alert")).toBeNull();
    fill(root, { name: "Silvio", email: "silvio@example.com", message: "Hello" });
    press(segment(root, "Support").querySelector("input") ?? segment(root, "Support"));
    root.querySelector<HTMLInputElement>(".block-contact__trap > input")!.value = "x";
    props.status = "success";
    flushSync();
    const alert = root.querySelector<HTMLElement>("form > .block-contact__alert:first-child")!;
    expect(alert.getAttribute("role")).toBe("status");
    expect(alert.getAttribute("tabindex")).toBe("-1");
    const inner = alert.querySelector(":scope > .alert.alert--success[role='alert']")!;
    expect(text(inner.querySelector(".alert__title"))).toBe("Sent");
    expect(inner.querySelector(".alert__message > [data-slot='successMessage']")).not.toBeNull();
    expect(document.activeElement).toBe(alert);
    expect(control(root, "name").value).toBe("Vinny");
    expect(control(root, "email").value).toBe("");
    expect(control(root, "message").value).toBe("");
    expect(checkedSegment(root)).toBe("Sales");
    expect(root.querySelector<HTMLInputElement>(".block-contact__trap > input")!.value).toBe("");
  });

  it("neither resets nor takes focus when it mounts already sent, and leaves a given topic alone", () => {
    const props = $state({
      fields: FIELDS,
      topics: TOPICS,
      topic: "support",
      status: "success" as "idle" | "success",
      successTitle: "Sent",
    });
    const root = render(Contact, props);
    const alert = root.querySelector(".block-contact__alert")!;
    expect(document.activeElement).not.toBe(alert);
    // A title alone still has the Alert's (empty) message.
    expect(text(alert.querySelector(".alert__message"))).toBe("");
    props.status = "idle";
    flushSync();
    props.status = "success";
    flushSync();
    expect(checkedSegment(root)).toBe("Support");
  });

  it("keeps what was typed and raises an alert when it fails, and shows none without words", () => {
    const props = $state({
      fields: FIELDS,
      status: "idle" as "idle" | "error" | "success",
      errorMessage: slot("errorMessage") as Snippet | undefined,
    });
    const root = render(Contact, props);
    fill(root, VALID);
    const name = control(root, "name");
    name.focus();
    props.status = "error";
    flushSync();
    const alert = root.querySelector(".block-contact__alert")!;
    expect(alert.hasAttribute("role")).toBe(false);
    const inner = alert.querySelector(":scope > .alert.alert--error[role='alert']")!;
    expect(inner.querySelector(".alert__title")).toBeNull();
    expect(inner.querySelector(".alert__message > [data-slot='errorMessage']")).not.toBeNull();
    expect(control(root, "name").value).toBe(" Vinny Rossi ");
    expect(document.activeElement).toBe(name);
    // A status it has no words for shows nothing.
    props.status = "success";
    flushSync();
    expect(root.querySelector(".block-contact__alert")).toBeNull();
  });

  it("puts the captcha between the fields and the button, and the note under it", () => {
    const root = render(Contact, {
      title: "Contact",
      fields: FIELDS,
      topics: TOPICS,
      honeypot: "website",
      status: "error",
      errorTitle: "Not sent",
      captcha: slot("captcha"),
      note: slot("note"),
      actions: slot("actions"),
    });
    expect(childClasses(root.querySelector("form"))).toEqual([
      "block-contact__alert",
      "block-contact__topics",
      "block-contact__fields",
      "block-contact__trap",
      "block-contact__captcha",
      "block-contact__submit",
      "block-contact__note",
    ]);
    expect(root.querySelector(".block-contact__captcha > [data-slot='captcha']")).not.toBeNull();
    expect(root.querySelector(".block-contact__note")!.className).toBe(
      "block-contact__note text-default-body-small",
    );
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
  });

  it("swaps its host, hands the section props on, and keeps the caller's name", () => {
    const root = render(Contact, {
      title: "Contact",
      fields: FIELDS,
      as: "aside",
      tone: "inverse",
      padding: "lg",
      width: "md",
      class: "mine",
      id: "contact",
      "aria-label": "Write to us",
    });
    expect(root.tagName).toBe("ASIDE");
    expect(root.id).toBe("contact");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(classes(root)).toEqual(expect.arrayContaining(["mine", "block-section--padding-lg"]));
    expect(root.querySelector(".block-container--md")).not.toBeNull();
    expect(root.getAttribute("aria-label")).toBe("Write to us");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("ContactDialog", () => {
  const openDialog = async () => {
    press(target!.querySelector("[data-trigger]"));
    await settle();
    return dialog()!;
  };
  const bound = (name: string) => text(target!.querySelector(`[data-bound="${name}"]`));
  const mountBound = () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(FormsBound, {
      target,
      props: {
        fields: FIELDS,
        topics: TOPICS,
        locations: PLACES,
        steps: STEPS,
        categories: CATEGORIES,
      },
    });
    flushSync();
  };

  it("renders its trigger alone until it is opened, then a dialog named by its title", async () => {
    mountBound();
    const trigger = target!.querySelector("[data-trigger]")!;
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.classList.contains("btn--secondary")).toBe(true);
    expect(dialog()).toBeNull();
    expect(document.querySelector(".block-contact-dialog")).toBeNull();
    expect(all(document, "form.block-contact__form")).toHaveLength(1);

    const popup = await openDialog();
    expect(bound("dialogOpen")).toBe("true");
    expect(classes(popup)).toEqual(
      expect.arrayContaining(["dialog__popup", "dialog__popup--md", "block-contact-dialog"]),
    );
    const header = popup.querySelector(":scope > .block-contact-dialog__header")!;
    const title = header.querySelector(".dialog__title")!;
    expect(text(title)).toBe("Talk to us");
    expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
    expect(header.querySelector(".dialog__description")).toBeNull();
    expect(popup.querySelector(":scope > form.block-contact__form")).not.toBeNull();
    expect(popup.querySelector(".dialog__close")).not.toBeNull();
  });

  it("validates and submits as Contact does, and never closes itself", async () => {
    const onContactSubmit = vi.fn();
    const onOpenChange = vi.fn();
    const props = $state({
      title: "Talk to us",
      description: "We answer within a day.",
      fields: FIELDS,
      submitLabel: "Send",
      defaultOpen: true,
      class: "mine",
      status: "idle" as "idle" | "success",
      successTitle: "Sent",
      note: slot("note"),
      onContactSubmit,
      onOpenChange,
    });
    render(ContactDialog, props);
    await settle();
    const popup = dialog()!;
    expect(popup.classList.contains("mine")).toBe(true);
    const description = popup.querySelector(".block-contact-dialog__header .dialog__description")!;
    expect(text(description)).toBe("We answer within a day.");
    expect(popup.getAttribute("aria-describedby")).toBe(description.id);
    expect(popup.querySelector(".block-contact__note > [data-slot='note']")).not.toBeNull();
    submit(popup);
    expect(fieldError(popup, "name")).toBe("This field is required.");
    expect(document.activeElement).toBe(control(popup, "name"));
    fill(popup, VALID);
    submit(popup);
    expect(onContactSubmit).toHaveBeenCalledOnce();
    props.status = "success";
    flushSync();
    await settle();
    expect(dialog()).toBe(popup);
    expect(document.activeElement).toBe(popup.querySelector(".block-contact__alert"));
    expect(onOpenChange).not.toHaveBeenCalled();
    // The library's close button asks, and the block follows.
    press(popup.querySelector(".dialog__close"));
    await settle();
    expectCalledOnceWith(onOpenChange, false);
    expect(dialog()).toBeNull();
  });

  it("follows a bound open, and starts each opening fresh", async () => {
    mountBound();
    const popup = await openDialog();
    type(control(popup, "name"), "Vinny");
    press(target!.querySelector('[data-set="dialogOpen"]'));
    await settle();
    expect(dialog()).toBeNull();
    expect(bound("dialogOpen")).toBe("false");
    press(target!.querySelector('[data-set="dialogOpen"]'));
    await settle();
    expect(control(dialog()!, "name").value).toBe("");
  });
});

// ── Locations ───────────────────────────────────────────────────────────────

const PLACES: Location[] = [
  {
    id: "harbour",
    name: "Harbour studio",
    address: ["12 Quay Street", "Northport NP1 4AB"],
    details: [
      { label: "Hours", value: "Mon to Fri" },
      { label: "Phone", value: "+1 555 010 0142", href: "tel:+15550100142" },
    ],
    action: { label: "Get directions", href: "#harbour" },
  },
  { id: "quay", name: "Quay office", address: [] },
  { name: "Hill depot" },
];

const selectButtons = (root: ParentNode) => all(root, "button.block-location__select");
const pressedPlaces = (root: ParentNode) =>
  selectButtons(root)
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map(text);

describe("Locations", () => {
  it("sets a list of places beside a map, each a card named by a heading", () => {
    const root = render(Locations, {
      title: "Where to find us",
      locations: PLACES,
      map: slot("map"),
      actions: slot("actions"),
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-locations",
        "block-locations--split",
        "block-locations--map-end",
        "block-locations--align-start",
        "block-locations--with-map",
      ].sort(),
    );
    expectNamedByTitle(root, "Where to find us");
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    const body = root.querySelector(".block-locations__layout > .block-locations__body")!;
    expect(childClasses(body)).toEqual(["block-locations__list", "block-locations__map"]);
    const frame = body.querySelector(":scope > .block-locations__map")!;
    expect(frame.getAttribute("role")).toBe("group");
    expect(frame.getAttribute("aria-label")).toBe("Map");
    expect(frame.querySelector(":scope > [data-slot='map']")).not.toBeNull();
    const list = body.querySelector("ul")!;
    expect(list.className).toBe("block-locations__list");
    const [harbour, quay, hill] = all(list, ":scope > li.block-location");
    const card = harbour!.querySelector(
      ":scope > .card.card--padding-none.block-location__card > .block-location__body",
    )!;
    expect([...card.children].map((el) => el.tagName)).toEqual(["H3", "ADDRESS", "DL", "DIV"]);
    const name = card.querySelector("h3")!;
    expect(name.className).toBe("block-location__name text-strong-heading-small");
    expect(text(name)).toBe("Harbour studio");
    expect(name.querySelector("button")).toBeNull();
    expect(
      all(card, "address.block-location__address > span.block-location__line").map(text),
    ).toEqual(["12 Quay Street", "Northport NP1 4AB"]);
    const details = card.querySelector("dl.block-location__details")!;
    expect(details.classList.contains("description-list--sm")).toBe(true);
    expect(all(details, "dt").map(text)).toEqual(["Hours", "Phone"]);
    const phone = details.querySelector("dd a.block-location__detail-link")!;
    expect(phone.getAttribute("href")).toBe("tel:+15550100142");
    expect(all(details, "dd a")).toHaveLength(1);
    const action = card.querySelector(".block-location__action > a")!;
    expect(action.getAttribute("href")).toBe("#harbour");
    expect(classes(action)).toEqual(expect.arrayContaining(["btn--link", "btn--md"]));
    // An empty address, no details and no action draw nothing.
    expect(quay!.querySelector("address, dl, .block-location__action")).toBeNull();
    expect(hill!.querySelector("address, dl, .block-location__action")).toBeNull();
  });

  it("puts the map first at the start, and above a grid of places when stacked", () => {
    const start = render(Locations, { locations: PLACES, mapPosition: "start", map: slot("map") });
    expect(start.classList.contains("block-locations--map-start")).toBe(true);
    expect(childClasses(start.querySelector(".block-locations__body"))).toEqual([
      "block-locations__map",
      "block-locations__list",
    ]);
    unmount(app!);
    target!.remove();
    const stacked = render(Locations, {
      locations: PLACES,
      layout: "stacked",
      map: slot("map"),
      mapLabel: "Our offices",
      align: "center",
    });
    expect(classes(stacked)).toEqual(
      expect.arrayContaining(["block-locations--stacked", "block-locations--align-center"]),
    );
    const body = stacked.querySelector(".block-locations__body")!;
    expect(body.firstElementChild!.getAttribute("aria-label")).toBe("Our offices");
    expect(classes(body.querySelector("ul"))).toEqual(
      ["block-grid", "block-grid--cols-3", "block-grid--gap-md", "block-locations__list"].sort(),
    );
  });

  it("is a grid of places across the full width with no map", () => {
    const root = render(Locations, { locations: PLACES.slice(0, 2) });
    expect(root.classList.contains("block-locations--no-map")).toBe(true);
    expect(root.querySelector(".block-locations__map")).toBeNull();
    expect(root.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    expectUntitled(root);
    // No title: a name is at the section's own level.
    expect(root.querySelector("h2.block-location__name")).not.toBeNull();
  });

  it("makes each name a toggle button when selectable, and marks the one pressed", () => {
    const onLocationActivate = vi.fn();
    const root = render(Locations, {
      title: "Offices",
      locations: PLACES,
      selectable: true,
      onLocationActivate,
    });
    const buttons = selectButtons(root);
    expect(buttons.map((b) => b.getAttribute("type"))).toEqual(["button", "button", "button"]);
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "false"]);
    expect(buttons[0]!.parentElement!.tagName).toBe("H3");
    expect(root.querySelector(".block-location--selected")).toBeNull();
    press(buttons[2]);
    // A place without an id goes by its name.
    expect(onLocationActivate).toHaveBeenLastCalledWith("Hill depot");
    expect(pressedPlaces(root)).toEqual(["Hill depot"]);
    expect(all(root, "li.block-location--selected")).toHaveLength(1);
    // No toggle-off: pressing it again keeps it, and still reports.
    press(buttons[2]);
    expect(onLocationActivate).toHaveBeenCalledTimes(2);
    expect(pressedPlaces(root)).toEqual(["Hill depot"]);
    press(buttons[0]);
    expect(onLocationActivate).toHaveBeenLastCalledWith("harbour");
    expect(pressedPlaces(root)).toEqual(["Harbour studio"]);
  });

  it("starts from defaultSelected, follows selected, and selects nothing it doesn't have", () => {
    const first = render(Locations, {
      locations: PLACES,
      selectable: true,
      defaultSelected: "quay",
    });
    expect(pressedPlaces(first)).toEqual(["Quay office"]);
    unmount(app!);
    target!.remove();
    const props = $state({
      locations: PLACES,
      selectable: true,
      selected: "harbour" as string | null,
      defaultSelected: "quay",
    });
    const root = render(Locations, props);
    expect(pressedPlaces(root)).toEqual(["Harbour studio"]);
    props.selected = "nowhere";
    flushSync();
    expect(pressedPlaces(root)).toEqual([]);
    // `null` is given too: nothing, not the default.
    props.selected = null;
    flushSync();
    expect(pressedPlaces(root)).toEqual([]);
    props.selected = "Hill depot";
    flushSync();
    expect(pressedPlaces(root)).toEqual(["Hill depot"]);
  });

  it("selects nothing when it isn't selectable", () => {
    const root = render(Locations, { locations: PLACES, selected: "harbour" });
    expect(selectButtons(root)).toEqual([]);
    expect(root.querySelector(".block-location--selected")).toBeNull();
  });

  it("sets its title at headingLevel, each name one below, never past h6, and takes a host and a name", () => {
    const root = render(Locations, {
      title: "Offices",
      headingLevel: 6,
      locations: PLACES,
      as: "div",
      tone: "subtle",
      class: "mine",
      "aria-labelledby": "elsewhere",
    });
    expect(root.tagName).toBe("DIV");
    expect(classes(root)).toEqual(expect.arrayContaining(["mine", "block-section--subtle"]));
    expect(root.getAttribute("aria-labelledby")).toBe("elsewhere");
    expect(root.querySelector("h6.section-header__title")).not.toBeNull();
    expect(root.querySelector("h6.block-location__name")).not.toBeNull();
  });
});

// ── Wizard ──────────────────────────────────────────────────────────────────

type Step = WizardStep & { content: string };
const STEPS: Step[] = [
  { id: "account", title: "Account", content: "Account fields" },
  {
    id: "profile",
    title: "Profile",
    description: "Tell us who you are.",
    optional: true,
    content: "Profile fields",
  },
  { id: "review", title: "Review", content: "Review fields" },
];
const stepContent: Snippet<[Step, number]> = createRawSnippet<[Step, number]>((step, index) => ({
  render: () => `<i data-item="content" data-index="${index()}">${step().content}</i>`,
}));
const LABELS = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Create account" };

const stepTitle = (root: ParentNode) =>
  root.querySelector<HTMLElement>(".block-wizard__step-title")!;
const triggers = (root: ParentNode) => all(root, ".block-wizard__steps .steps__trigger");
const selectedStep = (root: ParentNode) =>
  text(root.querySelector('.steps__trigger[aria-selected="true"] .steps__title'));
const wizardButtons = (root: ParentNode) =>
  all(root, ".block-wizard__buttons > button") as HTMLButtonElement[];
const forward = (root: ParentNode) => wizardButtons(root).at(-1)!;
const live = (root: ParentNode) => root.querySelector(".block-wizard__status")!;

describe("Wizard", () => {
  it("renders a titled section over the indicator and the first step's form", () => {
    const root = render(Wizard<Step>, {
      title: "Create your account",
      description: "Three steps.",
      steps: STEPS,
      stepContent,
      actions: slot("actions"),
      ...LABELS,
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-wizard",
        "block-wizard--stacked",
        "block-wizard--align-start",
        "block-wizard--linear",
      ].sort(),
    );
    expectNamedByTitle(root, "Create your account");
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    const layout = root.querySelector(".block-section__inner > .block-wizard__layout")!;
    expect(childClasses(layout)).toEqual(["section-header", "block-wizard__body"]);
    const body = layout.querySelector(":scope > .block-wizard__body")!;
    expect(childClasses(body)).toEqual([
      "block-wizard__steps",
      "block-wizard__form",
      "block-wizard__status",
    ]);
    const form = body.querySelector("form")!;
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(childClasses(form)).toEqual([
      "block-wizard__step",
      "block-wizard__content",
      "block-wizard__footer",
    ]);
    // One level under the section's title, focusable but out of the tab order.
    const heading = stepTitle(root);
    expect(heading.tagName).toBe("H3");
    expect(heading.className).toBe("block-wizard__step-title text-strong-heading-small");
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(text(heading)).toBe("Account");
    expect(root.querySelector(".block-wizard__step-description")).toBeNull();
    // Only the current step's content, called with the step and its index.
    const content = all(root, ".block-wizard__content > [data-item='content']");
    expect(content.map(text)).toEqual(["Account fields"]);
    expect(content[0]!.getAttribute("data-index")).toBe("0");
    // No footer slot: the buttons alone. No back button on the first step.
    expect(childClasses(root.querySelector(".block-wizard__footer"))).toEqual([
      "block-wizard__buttons",
    ]);
    const [next] = wizardButtons(root);
    expect(wizardButtons(root)).toHaveLength(1);
    expect(next!.type).toBe("submit");
    expect(classes(next)).toEqual(expect.arrayContaining(["btn--primary", "btn--md"]));
    expect(text(next)).toBe("Continue");
    // The live region starts empty, and nothing has taken focus.
    expect(live(root).getAttribute("role")).toBe("status");
    expect(live(root).textContent).toBe("");
    expect(document.activeElement).toBe(document.body);
  });

  it("draws the indicator with Steps: one tab per step, the current one selected, an optional one marked", () => {
    const root = render(Wizard<Step>, { steps: STEPS, optionalLabel: "Skippable", ...LABELS });
    const steps = root.querySelector(".block-wizard__steps > .steps")!;
    expect(classes(steps)).toEqual(
      expect.arrayContaining(["steps--horizontal", "steps--md", "steps--numbered"]),
    );
    expect(triggers(root).map((t) => text(t.querySelector(".steps__title")))).toEqual([
      "Account",
      "Profile",
      "Review",
    ]);
    expect(selectedStep(root)).toBe("Account");
    // Only the optional step has a description, and none is an empty string.
    expect(all(root, ".steps__description").map(text)).toEqual(["Skippable"]);
    // No panels and no buttons of Steps' own.
    expect(root.querySelector(".steps__content, .steps__actions")).toBeNull();
    expect(triggers(root).some((t) => t.hasAttribute("aria-controls"))).toBe(false);
    // No title: the step's heading takes the section's own level.
    expectUntitled(root);
    expect(stepTitle(root).tagName).toBe("H2");
  });

  it("marks the steps ahead unreachable when linear, and none when free", () => {
    const props = $state({ steps: STEPS, linear: true, defaultStep: "profile", ...LABELS });
    const root = render(Wizard<Step>, props);
    const disabled = () => triggers(root).map((t) => t.getAttribute("aria-disabled"));
    expect(disabled()).toEqual([null, null, "true"]);
    press(forward(root));
    expect(disabled()).toEqual([null, null, null]);
    press(wizardButtons(root)[0]);
    press(wizardButtons(root)[0]);
    expect(disabled()).toEqual([null, "true", "true"]);
    props.linear = false;
    flushSync();
    expect(disabled()).toEqual([null, null, null]);
    expect(root.classList.contains("block-wizard--linear")).toBe(false);
  });

  it("moves forwards and back, reports each step, and shows the complete label on the last", () => {
    const onStepChange = vi.fn();
    const onWizardComplete = vi.fn();
    const root = render(Wizard<Step>, {
      title: "Sign up",
      steps: STEPS,
      stepContent,
      onStepChange,
      onWizardComplete,
      ...LABELS,
    });
    press(forward(root));
    expect(onStepChange).toHaveBeenLastCalledWith("profile");
    expect(text(stepTitle(root))).toBe("Profile");
    expect(text(root.querySelector("p.block-wizard__step-description"))).toBe(
      "Tell us who you are.",
    );
    expect(root.querySelector(".block-wizard__step-description")!.className).toBe(
      "block-wizard__step-description text-default-body-medium",
    );
    expect(text(root.querySelector(".block-wizard__content"))).toBe("Profile fields");
    expect(selectedStep(root)).toBe("Profile");
    const [back, next] = wizardButtons(root);
    expect(back!.type).toBe("button");
    expect(back!.classList.contains("btn--secondary")).toBe(true);
    expect(text(back)).toBe("Back");
    expect(text(next)).toBe("Continue");
    // The form's own submit is the same path, so Enter in a field goes forwards.
    const event = submit(root);
    expect(event.defaultPrevented).toBe(true);
    expect(onStepChange).toHaveBeenLastCalledWith("review");
    expect(text(forward(root))).toBe("Create account");
    // Completing reports, and neither moves nor reports a step.
    press(forward(root));
    expect(onWizardComplete).toHaveBeenCalledOnce();
    expect(onStepChange).toHaveBeenCalledTimes(2);
    press(wizardButtons(root)[0]);
    expect(onStepChange).toHaveBeenLastCalledWith("profile");
    expect(text(stepTitle(root))).toBe("Profile");
  });

  it("moves focus to the step's title and announces it after a change, not before", () => {
    const root = render(Wizard<Step>, {
      steps: STEPS,
      stepLabel: "Part {current} of {total}",
      ...LABELS,
    });
    const heading = stepTitle(root);
    expect(live(root).textContent).toBe("");
    press(forward(root));
    expect(live(root).textContent).toBe("Part 2 of 3: Profile");
    // The same heading element, refocused.
    expect(stepTitle(root)).toBe(heading);
    expect(document.activeElement).toBe(heading);
    press(wizardButtons(root)[0]);
    expect(live(root).textContent).toBe("Part 1 of 3: Account");
  });

  // #221: without `stepContent` the step's own `content` is drawn, as React does.
  it("draws each step's own `content` without `stepContent`: a string as text, a snippet as markup", () => {
    const steps: WizardStep[] = [
      { id: "account", title: "Account", content: "Account fields" },
      {
        id: "profile",
        title: "Profile",
        content: markup('<input name="name">'),
      },
    ];
    const root = render(Wizard<WizardStep>, { steps, ...LABELS });
    const content = () => root.querySelector(".block-wizard__content")!;
    expect(text(content())).toBe("Account fields");
    press(forward(root));
    expect(content().querySelector('input[name="name"]')).not.toBeNull();
  });

  it("says the default step label", () => {
    const root = render(Wizard<Step>, { steps: STEPS, ...LABELS });
    press(forward(root));
    expect(live(root).textContent).toBe("Step 2 of 3: Profile");
  });

  it("starts on defaultStep, on the first step for an id it doesn't have, and follows a given step", () => {
    const second = render(Wizard<Step>, { steps: STEPS, defaultStep: "review", ...LABELS });
    expect(text(stepTitle(second))).toBe("Review");
    expect(text(forward(second))).toBe("Create account");
    unmount(app!);
    target!.remove();
    const unknown = render(Wizard<Step>, { steps: STEPS, defaultStep: "nope", ...LABELS });
    expect(text(stepTitle(unknown))).toBe("Account");
    unmount(app!);
    target!.remove();
    const props = $state({ steps: STEPS, step: "profile", ...LABELS });
    const root = render(Wizard<Step>, props);
    expect(text(stepTitle(root))).toBe("Profile");
    // A change from outside is announced and focused too.
    props.step = "review";
    flushSync();
    expect(text(stepTitle(root))).toBe("Review");
    expect(live(root).textContent).toBe("Step 3 of 3: Review");
    expect(document.activeElement).toBe(stepTitle(root));
  });

  it("asks validateStep before going forwards or completing, never on the way back, and stays when it says no", () => {
    let answer = false;
    const validateStep = vi.fn(() => answer);
    const onStepChange = vi.fn();
    const onWizardComplete = vi.fn();
    const root = render(Wizard<Step>, {
      steps: STEPS,
      defaultStep: "profile",
      validateStep,
      onStepChange,
      onWizardComplete,
      ...LABELS,
    });
    press(forward(root));
    expect(validateStep).toHaveBeenLastCalledWith("profile", "next");
    expect(onStepChange).not.toHaveBeenCalled();
    expect(text(stepTitle(root))).toBe("Profile");
    expect(live(root).textContent).toBe("");
    answer = true;
    press(forward(root));
    expect(text(stepTitle(root))).toBe("Review");
    answer = false;
    press(forward(root));
    expect(validateStep).toHaveBeenLastCalledWith("review", "complete");
    expect(onWizardComplete).not.toHaveBeenCalled();
    answer = true;
    press(forward(root));
    expect(onWizardComplete).toHaveBeenCalledOnce();
    const asked = validateStep.mock.calls.length;
    answer = false;
    press(wizardButtons(root)[0]);
    expect(validateStep).toHaveBeenCalledTimes(asked);
    expect(text(stepTitle(root))).toBe("Profile");
  });

  it("holds both buttons while a validateStep promise is pending, then moves", async () => {
    let resolve!: (ok: boolean) => void;
    const validateStep = vi.fn(() => new Promise<boolean>((r) => (resolve = r)));
    const onStepChange = vi.fn();
    const root = render(Wizard<Step>, {
      steps: STEPS,
      defaultStep: "profile",
      validateStep,
      onStepChange,
      ...LABELS,
    });
    press(forward(root));
    const [back, next] = wizardButtons(root);
    expect(back!.disabled).toBe(true);
    expect(next!.getAttribute("aria-busy")).toBe("true");
    // Held still: another submit, Back and the indicator all do nothing.
    submit(root);
    press(back);
    press(triggers(root)[0]);
    expect(validateStep).toHaveBeenCalledOnce();
    expect(onStepChange).not.toHaveBeenCalled();
    resolve(true);
    await settle();
    expectCalledOnceWith(onStepChange, "review");
    expect(text(stepTitle(root))).toBe("Review");
    expect(forward(root).hasAttribute("aria-busy")).toBe(false);
  });

  it("stays when a validateStep promise answers false, or rejects", async () => {
    const answers = [() => Promise.resolve(false), () => Promise.reject(new Error("offline"))];
    const onStepChange = vi.fn();
    const root = render(Wizard<Step>, {
      steps: STEPS,
      validateStep: () => answers.shift()!(),
      onStepChange,
      ...LABELS,
    });
    press(forward(root));
    await settle();
    press(forward(root));
    await settle();
    expect(answers).toEqual([]);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(text(stepTitle(root))).toBe("Account");
    expect(forward(root).hasAttribute("aria-busy")).toBe(false);
  });

  it("drops a late answer when the step changed while it waited, or the wizard has gone", async () => {
    let resolve!: (ok: boolean) => void;
    const onStepChange = vi.fn();
    const props = $state({
      steps: STEPS,
      step: "account",
      validateStep: () => new Promise<boolean>((r) => (resolve = r)),
      onStepChange,
      ...LABELS,
    });
    const root = render(Wizard<Step>, props);
    press(forward(root));
    props.step = "review";
    flushSync();
    resolve(true);
    await settle();
    expect(onStepChange).not.toHaveBeenCalled();
    expect(text(stepTitle(root))).toBe("Review");

    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    press(forward(root));
    unmount(app!);
    app = undefined;
    resolve(true);
    await settle();
    expect(error).not.toHaveBeenCalled();
  });

  it("shows the forward button loading, and holds still, while completing", () => {
    const onWizardComplete = vi.fn();
    const onStepChange = vi.fn();
    const root = render(Wizard<Step>, {
      steps: STEPS,
      defaultStep: "review",
      completing: true,
      onWizardComplete,
      onStepChange,
      ...LABELS,
    });
    const [back, next] = wizardButtons(root);
    expect(next!.getAttribute("aria-busy")).toBe("true");
    expect(back!.disabled).toBe(true);
    submit(root);
    press(triggers(root)[0]);
    expect(onWizardComplete).not.toHaveBeenCalled();
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it("when linear, goes back from the indicator and never forwards", () => {
    const onStepChange = vi.fn();
    const validateStep = vi.fn(() => true);
    const root = render(Wizard<Step>, {
      steps: STEPS,
      defaultStep: "profile",
      onStepChange,
      validateStep,
      ...LABELS,
    });
    // A press on a step ahead does nothing: not the wizard, and not the indicator.
    press(triggers(root)[2]);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(text(stepTitle(root))).toBe("Profile");
    expect(selectedStep(root)).toBe("Profile");
    // The current step: nothing either.
    press(triggers(root)[1]);
    expect(onStepChange).not.toHaveBeenCalled();
    press(triggers(root)[0]);
    expectCalledOnceWith(onStepChange, "account");
    expect(selectedStep(root)).toBe("Account");
    expect(validateStep).not.toHaveBeenCalled();
  });

  it("when not linear, jumps anywhere, asking validateStep on the way forwards", () => {
    let answer = false;
    const validateStep = vi.fn(() => answer);
    const onStepChange = vi.fn();
    const root = render(Wizard<Step>, {
      steps: STEPS,
      linear: false,
      validateStep,
      onStepChange,
      ...LABELS,
    });
    press(triggers(root)[2]);
    expect(validateStep).toHaveBeenLastCalledWith("account", "next");
    // Refused: the wizard stays, and so does the indicator.
    expect(onStepChange).not.toHaveBeenCalled();
    expect(selectedStep(root)).toBe("Account");
    answer = true;
    press(triggers(root)[2]);
    expect(onStepChange).toHaveBeenLastCalledWith("review");
    expect(selectedStep(root)).toBe("Review");
    expect(text(stepTitle(root))).toBe("Review");
    validateStep.mockClear();
    press(triggers(root)[0]);
    expect(validateStep).not.toHaveBeenCalled();
    expect(selectedStep(root)).toBe("Account");
  });

  it("puts the footer slot before the buttons, names its layout and alignment, and hands the section props on", () => {
    const root = render(Wizard<Step>, {
      title: "Sign up",
      headingLevel: 6,
      steps: STEPS,
      layout: "sidebar",
      align: "center",
      footer: slot("footer"),
      as: "div",
      tone: "subtle",
      width: "md",
      class: "mine",
      "aria-label": "Sign up form",
      ...LABELS,
    });
    expect(root.tagName).toBe("DIV");
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "mine",
        "block-section--subtle",
        "block-wizard--sidebar",
        "block-wizard--align-center",
      ]),
    );
    expect(root.querySelector(".block-container--md")).not.toBeNull();
    expect(root.getAttribute("aria-label")).toBe("Sign up form");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    expect(stepTitle(root).tagName).toBe("H6");
    // The same indicator in both layouts: the stylesheet turns it.
    expect(root.querySelector(".steps--horizontal")).not.toBeNull();
    expect(childClasses(root.querySelector(".block-wizard__footer"))).toEqual([
      "block-wizard__extra",
      "block-wizard__buttons",
    ]);
    expect(root.querySelector(".block-wizard__extra > [data-slot='footer']")).not.toBeNull();
  });

  it("renders the heading alone with no steps", () => {
    const root = render(Wizard, { title: "Sign up", steps: [], ...LABELS });
    expect(childClasses(root.querySelector(".block-wizard__layout"))).toEqual(["section-header"]);
  });

  it("gives each step's content a fresh element", () => {
    const root = render(Wizard<Step>, { steps: STEPS, stepContent, ...LABELS });
    const first = root.querySelector(".block-wizard__content")!;
    press(forward(root));
    expect(root.querySelector(".block-wizard__content")).not.toBe(first);
    expect(all(root, ".block-wizard__content")).toHaveLength(1);
  });
});

// ── CookieConsent ───────────────────────────────────────────────────────────

const CATEGORIES: ConsentCategory[] = [
  { id: "necessary", label: "Necessary", description: "The site needs them.", required: true },
  { id: "analytics", label: "Analytics", description: "How the site is used." },
  { id: "marketing", label: "Marketing" },
];
const CONSENT_TEXT = {
  acceptLabel: "Accept all",
  rejectLabel: "Reject all",
  customizeLabel: "Customize",
  saveLabel: "Save choices",
  preferencesTitle: "Cookie preferences",
};
const message = () => markup('<span data-slot="message">We use cookies.</span>');
const banner = () => document.querySelector<HTMLElement>(".block-cookie-consent--banner");
const choice = (root: ParentNode, at: 1 | 2) =>
  root.querySelector<HTMLElement>(`.block-cookie-consent__choices > button:nth-child(${at})`)!;
const more = (root: ParentNode) =>
  root.querySelector<HTMLElement>("button.block-cookie-consent__more");
const switches = (root: ParentNode) =>
  all(root, `.block-cookie-consent__category ${part("switch", "root")}`);
const switchStates = (root: ParentNode) =>
  switches(root).map((el) => el.getAttribute("data-state") === "checked");
const flip = (root: ParentNode, at: number) =>
  press(switches(root)[at]!.querySelector("input") ?? switches(root)[at]);

describe("CookieConsent, banner", () => {
  it("renders a region named Cookie consent with the message and three buttons", () => {
    const root = render(CookieConsent, {
      title: "Cookies",
      message: message(),
      categories: CATEGORIES,
      ...CONSENT_TEXT,
    });
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-cookie-consent block-cookie-consent--banner");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-label")).toBe("Cookie consent");
    const layout = root.querySelector(
      ":scope > .block-cookie-consent__panel > .block-cookie-consent__layout",
    )!;
    expect(childClasses(layout)).toEqual([
      "block-cookie-consent__text",
      "block-cookie-consent__actions",
    ]);
    const title = layout.querySelector(".block-cookie-consent__text > p")!;
    expect(title.className).toBe("block-cookie-consent__title text-strong-body-large");
    expect(text(title)).toBe("Cookies");
    const body = layout.querySelector(".block-cookie-consent__text > div")!;
    expect(body.className).toBe("block-cookie-consent__message text-default-body-medium");
    expect(body.querySelector(":scope > [data-slot='message']")).not.toBeNull();
    const customize = more(root)!;
    expect(text(customize)).toBe("Customize");
    expect(customize.getAttribute("aria-haspopup")).toBe("dialog");
    expect(classes(customize)).toEqual(expect.arrayContaining(["btn--tertiary", "btn--md"]));
    // Reject and accept are the same Button, side by side.
    const [reject, accept] = [choice(root, 1), choice(root, 2)];
    expect(text(reject)).toBe("Reject all");
    expect(text(accept)).toBe("Accept all");
    expect(classes(reject)).toEqual(classes(accept));
    expect(reject.classList.contains("btn--primary")).toBe(true);
    // The switches wait behind customize.
    expect(document.querySelector(part("switch", "root"))).toBeNull();
    expect(dialog()).toBeNull();
  });

  it("takes a name, a host element, a class and attributes, and has no title without one", () => {
    const root = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      regionLabel: "Privacy",
      as: "aside",
      class: "mine",
      id: "consent",
      ...CONSENT_TEXT,
    });
    expect(root.tagName).toBe("ASIDE");
    expect(root.id).toBe("consent");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Privacy");
    expect(root.querySelector(".block-cookie-consent__title")).toBeNull();
    unmount(app!);
    target!.remove();
    // aria-label and aria-labelledby win over regionLabel.
    const labelled = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      "aria-label": "Mine",
      ...CONSENT_TEXT,
    });
    expect(labelled.getAttribute("aria-label")).toBe("Mine");
    unmount(app!);
    target!.remove();
    const by = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      "aria-labelledby": "heading",
      ...CONSENT_TEXT,
    });
    expect(by.hasAttribute("aria-label")).toBe(false);
    expect(by.getAttribute("aria-labelledby")).toBe("heading");
  });

  it("has no customize button without an optional category, or without its label", () => {
    const required = render(CookieConsent, {
      message: message(),
      categories: [CATEGORIES[0]!],
      ...CONSENT_TEXT,
    });
    expect(more(required)).toBeNull();
    unmount(app!);
    target!.remove();
    const unlabelled = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      acceptLabel: "Accept",
      rejectLabel: "Reject",
    });
    expect(more(unlabelled)).toBeNull();
  });

  it("accept saves every category true, reject every optional one false, and each closes", () => {
    const onConsentSave = vi.fn();
    const onConsentChange = vi.fn();
    const onOpenChange = vi.fn();
    const props = { message: message(), categories: CATEGORIES, ...CONSENT_TEXT };
    const root = render(CookieConsent, { ...props, onConsentSave, onConsentChange, onOpenChange });
    press(choice(root, 2));
    const everything = { necessary: true, analytics: true, marketing: true };
    expectCalledOnceWith(onConsentChange, everything);
    expectCalledOnceWith(onConsentSave, everything, "accept");
    expectCalledOnceWith(onOpenChange, false);
    // Closed: nothing at all, not an empty host.
    expect(banner()).toBeNull();
    expect(target!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe("");
    unmount(app!);
    target!.remove();

    onConsentChange.mockClear();
    const again = render(CookieConsent, { ...props, onConsentSave, onConsentChange });
    press(choice(again, 1));
    expect(onConsentSave).toHaveBeenLastCalledWith(
      { necessary: true, analytics: false, marketing: false },
      "reject",
    );
    // Nothing was allowed, so reject changed nothing.
    expect(onConsentChange).not.toHaveBeenCalled();
    expect(banner()).toBeNull();
  });

  it("customize opens a dialog named by preferencesTitle, with a switch per category", async () => {
    const root = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      defaultConsent: { necessary: false, analytics: true },
      ...CONSENT_TEXT,
    });
    press(more(root));
    await settle();
    const popup = dialog()!;
    expect(classes(popup)).toEqual(
      expect.arrayContaining([
        "dialog__popup",
        "block-cookie-consent__dialog",
        "block-cookie-consent__preferences",
      ]),
    );
    const title = popup.querySelector(".dialog__title")!;
    expect(text(title)).toBe("Cookie preferences");
    expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
    expect(popup.hasAttribute("aria-label")).toBe(false);
    expect(popup.querySelector(".dialog__close")).not.toBeNull();
    const items = all(popup, "ul.block-cookie-consent__categories > li");
    expect(items.map((li) => li.className)).toEqual(
      Array(3).fill("block-cookie-consent__category"),
    );
    expect(items.map((li) => text(li.querySelector(part("switch", "label"))))).toEqual([
      "Necessary",
      "Analytics",
      "Marketing",
    ]);
    // A required category is on whatever defaultConsent says, and disabled.
    expect(switchStates(popup)).toEqual([true, true, false]);
    expect(switches(popup).map((el) => el.hasAttribute("data-disabled"))).toEqual([
      true,
      false,
      false,
    ]);
    const description = items[0]!.querySelector("p")!;
    expect(description.className).toBe(
      "block-cookie-consent__category-description text-default-body-small",
    );
    expect(items[2]!.querySelector("p")).toBeNull();
    const save = popup.querySelector(".dialog__footer.block-cookie-consent__actions > button")!;
    expect(text(save)).toBe("Save choices");
    expect(save.classList.contains("btn--primary")).toBe(true);
    // The banner is still there behind it.
    expect(banner()).toBe(root);
  });

  it("names the preferences by regionLabel without a title", async () => {
    const root = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      ...CONSENT_TEXT,
      preferencesTitle: undefined,
    });
    press(more(root));
    await settle();
    expect(dialog()!.getAttribute("aria-label")).toBe("Cookie consent");
    expect(dialog()!.querySelector(".dialog__title")).toBeNull();
  });

  it("flips a switch, reports it, and saves the switches as set", async () => {
    const onConsentSave = vi.fn();
    const onConsentChange = vi.fn();
    const root = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      onConsentSave,
      onConsentChange,
      ...CONSENT_TEXT,
    });
    press(more(root));
    await settle();
    flip(dialog()!, 2);
    const chosen = { necessary: true, analytics: false, marketing: true };
    expectCalledOnceWith(onConsentChange, chosen);
    expect(switchStates(dialog()!)).toEqual([true, false, true]);
    press(dialog()!.querySelector(".dialog__footer > button"));
    await settle();
    expectCalledOnceWith(onConsentSave, chosen, "save");
    // A save as set is no change.
    expect(onConsentChange).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
    expect(banner()).toBeNull();
  });

  it("closes the preferences without saving, back to the banner, focus on customize", async () => {
    const onConsentSave = vi.fn();
    const onOpenChange = vi.fn();
    const root = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      onConsentSave,
      onOpenChange,
      ...CONSENT_TEXT,
    });
    press(more(root));
    await settle();
    flip(dialog()!, 1);
    press(dialog()!.querySelector(".dialog__close"));
    await settle();
    await afterFocusReturns();
    expect(dialog()).toBeNull();
    expect(banner()).toBe(root);
    expect(onConsentSave).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(more(root));
    // The switches keep what was flipped. Escape closes it too.
    press(more(root));
    await settle();
    expect(switchStates(dialog()!)).toEqual([true, true, false]);
    key(dialog()!, "Escape");
    await settle();
    expect(dialog()).toBeNull();
    expect(banner()).toBe(root);
  });

  it("follows consent when it is given", async () => {
    const props = $state({
      message: message(),
      categories: CATEGORIES,
      consent: { analytics: true } as Record<string, boolean>,
      ...CONSENT_TEXT,
    });
    const root = render(CookieConsent, props);
    press(more(root));
    await settle();
    expect(switchStates(dialog()!)).toEqual([true, true, false]);
    props.consent = { marketing: true };
    flushSync();
    expect(switchStates(dialog()!)).toEqual([true, false, true]);
  });

  it("starts closed with defaultOpen false, and follows open", () => {
    const closed = render(CookieConsent, {
      message: message(),
      categories: CATEGORIES,
      defaultOpen: false,
      ...CONSENT_TEXT,
    });
    expect(closed).toBeNull();
    unmount(app!);
    target!.remove();
    const props = $state({
      message: message(),
      categories: CATEGORIES,
      open: false,
      ...CONSENT_TEXT,
    });
    render(CookieConsent, props);
    expect(banner()).toBeNull();
    props.open = true;
    flushSync();
    expect(banner()).not.toBeNull();
  });
});

describe("CookieConsent, dialog", () => {
  const mountDialog = async (extra: Record<string, unknown> = {}) => {
    render(CookieConsent, {
      variant: "dialog",
      title: "Cookies",
      message: message(),
      categories: CATEGORIES,
      ...CONSENT_TEXT,
      ...extra,
    } as never);
    await settle();
    return dialog()!;
  };

  it("renders a modal dialog named by its title, described by its message", async () => {
    const popup = await mountDialog({ class: "mine", id: "consent" });
    expect(popup.getAttribute("role")).toBe("dialog");
    expect(popup.classList.contains("block-cookie-consent__dialog")).toBe(true);
    // No way out but a choice.
    expect(popup.querySelector(".dialog__close")).toBeNull();
    const body = popup.querySelector(":scope > div.block-cookie-consent")!;
    expect(classes(body)).toEqual(
      ["block-cookie-consent", "block-cookie-consent--dialog", "mine"].sort(),
    );
    expect(body.id).toBe("consent");
    expect(body.hasAttribute("role")).toBe(false);
    expect(childClasses(body)).toEqual([
      "block-cookie-consent__text",
      "block-cookie-consent__categories",
      "dialog__footer",
    ]);
    const title = body.querySelector(".block-cookie-consent__text > .dialog__title")!;
    expect(title.classList.contains("block-cookie-consent__title")).toBe(true);
    expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
    const description = body.querySelector(".block-cookie-consent__text > .dialog__description")!;
    expect(description.tagName).toBe("DIV");
    expect(description.classList.contains("block-cookie-consent__message")).toBe(true);
    expect(description.querySelector("[data-slot='message']")).not.toBeNull();
    expect(popup.getAttribute("aria-describedby")).toBe(description.id);
    expect(switchStates(popup)).toEqual([true, false, false]);
    const footer = body.querySelector(".dialog__footer.block-cookie-consent__actions")!;
    expect([...footer.children].map((el) => el.tagName)).toEqual(["BUTTON", "DIV"]);
    const save = more(footer)!;
    expect(text(save)).toBe("Save choices");
    expect(save.classList.contains("btn--tertiary")).toBe(true);
    expect(save.hasAttribute("aria-haspopup")).toBe(false);
  });

  it("is named by regionLabel when it has no title, and takes a host", async () => {
    const popup = await mountDialog({ title: undefined, regionLabel: "Privacy", as: "section" });
    expect(popup.getAttribute("aria-label")).toBe("Privacy");
    expect(popup.querySelector(".dialog__title")).toBeNull();
    expect(popup.querySelector(":scope > section.block-cookie-consent--dialog")).not.toBeNull();
  });

  it("can't be dismissed by Escape: a visitor has to choose", async () => {
    const onOpenChange = vi.fn();
    const onConsentSave = vi.fn();
    const popup = await mountDialog({ onOpenChange, onConsentSave });
    key(popup, "Escape");
    await settle();
    expect(dialog()).toBe(popup);
    expect(popup.getAttribute("data-state")).toBe("open");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onConsentSave).not.toHaveBeenCalled();
  });

  it("saves the switches as set, accepts and rejects, and closes each time", async () => {
    const onConsentSave = vi.fn();
    const onOpenChange = vi.fn();
    let popup = await mountDialog({ onConsentSave, onOpenChange });
    flip(popup, 1);
    press(more(popup));
    await settle();
    expect(onConsentSave).toHaveBeenLastCalledWith(
      { necessary: true, analytics: true, marketing: false },
      "save",
    );
    expectCalledOnceWith(onOpenChange, false);
    expect(dialog()).toBeNull();
    unmount(app!);
    target!.remove();
    popup = await mountDialog({ onConsentSave });
    press(choice(popup, 2));
    await settle();
    expect(onConsentSave).toHaveBeenLastCalledWith(
      { necessary: true, analytics: true, marketing: true },
      "accept",
    );
    expect(dialog()).toBeNull();
    unmount(app!);
    target!.remove();
    popup = await mountDialog({ onConsentSave, defaultConsent: { analytics: true } });
    press(choice(popup, 1));
    await settle();
    expect(onConsentSave).toHaveBeenLastCalledWith(
      { necessary: true, analytics: false, marketing: false },
      "reject",
    );
  });

  it("has no save button without an optional category or its label, and no list without categories", async () => {
    let popup = await mountDialog({ categories: [CATEGORIES[0]!] });
    expect(more(popup)).toBeNull();
    unmount(app!);
    target!.remove();
    popup = await mountDialog({ saveLabel: undefined });
    expect(more(popup)).toBeNull();
    unmount(app!);
    target!.remove();
    popup = await mountDialog({ categories: [] });
    expect(popup.querySelector(".block-cookie-consent__categories")).toBeNull();
  });
});

// ── StatusPage ──────────────────────────────────────────────────────────────

const ACTIONS: StatusPageAction[] = [
  { label: "Back to home", href: "#home" },
  { label: "Read the docs", href: "#docs" },
  { label: "Contact support", href: "#support", intent: "link" },
];

describe("StatusPage", () => {
  it("renders a centred not-found page, its title an h1 that names the section", () => {
    const root = render(StatusPage, {
      title: "Page not found",
      description: "It has moved.",
      code: "404",
    });
    expect(root.tagName).toBe("SECTION");
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-lg",
        "block-status-page",
        "block-status-page--centered",
        "block-status-page--not-found",
        "block-status-page--align-center",
      ].sort(),
    );
    expect(root.hasAttribute("role")).toBe(false);
    expectNamedByTitle(root, "Page not found", 1);
    const layout = root.querySelector(".block-section__inner > .block-status-page__layout")!;
    expect(childClasses(layout)).toEqual(["block-status-page__body"]);
    // No actions and no children: neither wrapper.
    expect(childClasses(layout.firstElementChild)).toEqual([
      "block-status-page__icon",
      "block-status-page__code",
      "section-header",
    ]);
    const icon = root.querySelector(".block-status-page__icon > .featured-icon")!;
    expect(classes(icon)).toEqual(
      expect.arrayContaining(["featured-icon--neutral", "featured-icon--xl"]),
    );
    const code = root.querySelector("p.block-status-page__code")!;
    expect(code.className).toBe("block-status-page__code text-strong-display-large");
    expect(code.getAttribute("aria-hidden")).toBe("true");
    expect(text(code)).toBe("404");
    const header = root.querySelector(".section-header")!;
    expect(header.classList.contains("section-header--center")).toBe(true);
    expect(text(header.querySelector(".section-header__description"))).toBe("It has moved.");
    expect(header.querySelector(".section-header__actions")).toBeNull();
  });

  it.each([
    ["not-found", "neutral", null],
    ["error", "error", "alert"],
    ["success", "success", "status"],
    ["maintenance", "caution", null],
  ] as const)("picks %s's colour and role", (status, color, role) => {
    const root = render(StatusPage, { title: "Something", status });
    expect(root.classList.contains(`block-status-page--${status}`)).toBe(true);
    expect(root.querySelector(`.featured-icon--${color}`)).not.toBeNull();
    expect(root.getAttribute("role")).toBe(role);
    expect(root.querySelector(".block-status-page__code")).toBeNull();
  });

  it("takes an icon of its own, in the status's colour", () => {
    const root = render(StatusPage, { title: "Failed", status: "error", icon: StubIcon });
    const icon = root.querySelector(".featured-icon--error")!;
    expect(icon.querySelector("[data-stub-icon]")).not.toBeNull();
  });

  it("keeps a caller's role when the status has none, and its own when it has", () => {
    const kept = render(StatusPage, { title: "Down", status: "maintenance", role: "note" });
    expect(kept.getAttribute("role")).toBe("note");
    unmount(app!);
    target!.remove();
    const own = render(StatusPage, { title: "Failed", status: "error", role: "note" });
    expect(own.getAttribute("role")).toBe("alert");
  });

  it("draws its actions as large buttons, the first primary and the rest secondary unless they say", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(StatusPage, {
      title: "Page not found",
      actions: [{ ...ACTIONS[0]!, onClick }, ACTIONS[1]!, ACTIONS[2]!],
    });
    const links = all(root, ".block-status-page__actions > a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#home", "#docs", "#support"]);
    expect(links.map((a) => a.hasAttribute("data-block-link"))).toEqual([true, true, true]);
    expect(links.map((a) => a.classList.contains("btn--lg"))).toEqual([true, true, true]);
    expect(links[0]!.classList.contains("btn--primary")).toBe(true);
    expect(links[1]!.classList.contains("btn--secondary")).toBe(true);
    expect(links[2]!.classList.contains("btn--link")).toBe(true);
    // The intent is the Button's, never an attribute.
    expect(links[2]!.hasAttribute("intent")).toBe(false);
    (links[0] as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    unmount(app!);
    target!.remove();
    const none = render(StatusPage, { title: "Page not found", actions: [] });
    expect(none.querySelector(".block-status-page__actions")).toBeNull();
  });

  it("puts its children under the actions", () => {
    const root = render(StatusPage, {
      title: "Page not found",
      actions: ACTIONS,
      children: slot("children"),
    });
    expect(childClasses(root.querySelector(".block-status-page__body")).slice(-2)).toEqual([
      "block-status-page__actions",
      "block-status-page__content",
    ]);
    expect(root.querySelector(".block-status-page__content > [data-slot='children']")).not.toBe(
      null,
    );
  });

  it("splits: the text starts at the edge, beside its media, which a centred page ignores", () => {
    const split = render(StatusPage, { title: "Down", layout: "split", media: slot("media") });
    expect(classes(split)).toEqual(
      expect.arrayContaining(["block-status-page--split", "block-status-page--align-start"]),
    );
    expect(split.querySelector(".section-header--center")).toBeNull();
    expect(childClasses(split.querySelector(".block-status-page__layout"))).toEqual([
      "block-status-page__body",
      "block-status-page__media",
    ]);
    expect(split.querySelector(".block-status-page__media > [data-slot='media']")).not.toBeNull();
    unmount(app!);
    target!.remove();
    const bare = render(StatusPage, { title: "Down", layout: "split", align: "center" });
    expect(bare.querySelector(".block-status-page__media")).toBeNull();
    expect(bare.classList.contains("block-status-page--align-center")).toBe(true);
    unmount(app!);
    target!.remove();
    const centred = render(StatusPage, { title: "Down", align: "start", media: slot("media") });
    expect(centred.querySelector(".block-status-page__media, [data-slot='media']")).toBeNull();
    expect(centred.classList.contains("block-status-page--align-start")).toBe(true);
  });

  it("takes a heading level and a name of its own, and hands tone, padding, width and a host on", () => {
    const root = render(StatusPage, {
      title: "Page not found",
      headingLevel: 2,
      tone: "inverse",
      padding: "sm",
      width: "sm",
      as: "main",
      class: "mine",
      "aria-label": "Not found",
    });
    expect(root.tagName).toBe("MAIN");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(classes(root)).toEqual(expect.arrayContaining(["mine", "block-section--padding-sm"]));
    expect(root.querySelector(".block-container--sm")).not.toBeNull();
    expect(root.getAttribute("aria-label")).toBe("Not found");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    // The span keeps its id; the section just doesn't point at it.
    expect(root.querySelector("h2.section-header__title > span")!.id).not.toBe("");
  });
});

// ── Reviews ─────────────────────────────────────────────────────────────────

const REVIEWS: Review[] = [
  {
    id: "vinny",
    author: { name: "Vinny Rossi", description: "Design lead", avatar: "/vinny.png" },
    rating: 5,
    title: "Fits our theme",
    body: "We changed the tokens once.",
    date: "3 March 2026",
    dateTime: "2026-03-03",
    badge: "Verified",
  },
  { author: { name: "Silvio Dante" }, rating: 3.4, body: "Good, with gaps." },
];
const SUMMARY: ReviewSummary = { average: 4.56, count: 128, distribution: [90, 20, 10, 5, 3] };

const ratingWords = (root: ParentNode) => all(root, ".block-reviews__sr").map(text);

describe("Reviews", () => {
  it("centres a title over a summary: the average, its stars, and the count line", () => {
    const root = render(Reviews, {
      title: "What customers say",
      summary: { average: 4.56, count: 128 },
      summaryLabel: "Based on 128 reviews",
      reviews: REVIEWS,
      actions: slot("actions"),
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-reviews",
        "block-reviews--stacked",
        "block-reviews--align-center",
      ].sort(),
    );
    expectNamedByTitle(root, "What customers say");
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    const body = root.querySelector(".block-reviews__layout > .block-reviews__body")!;
    expect(childClasses(body)).toEqual(["block-reviews__summary", "block-reviews__main"]);
    // No distribution and no action: the score alone.
    const summary = body.querySelector(":scope > .block-reviews__summary")!;
    expect(childClasses(summary)).toEqual(["block-reviews__score"]);
    const score = summary.querySelector(".block-reviews__score")!;
    expect(childClasses(score)).toEqual([
      "block-reviews__average",
      "block-reviews__rating",
      "block-reviews__count",
    ]);
    const average = score.querySelector("p.block-reviews__average")!;
    expect(average.getAttribute("aria-hidden")).toBe("true");
    expect(text(average)).toBe("4.6");
    const stars = score.querySelector(".block-reviews__rating > span.block-reviews__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    const group = stars.querySelector(".rating-group")!;
    expect(group.classList.contains("rating-group--lg")).toBe(true);
    expect(all(group, part("rating-group", "item"))).toHaveLength(5);
    expect(text(score.querySelector(".block-reviews__rating > span.block-reviews__sr"))).toBe(
      "4.6 out of 5 stars",
    );
    expect(score.querySelector("p.block-reviews__count")!.className).toBe(
      "block-reviews__count text-default-body-medium",
    );
    expect(text(score.querySelector(".block-reviews__count"))).toBe("Based on 128 reviews");
  });

  it("spreads the scores over a row each: a label, a meter named by it, and the count", () => {
    const root = render(Reviews, { summary: SUMMARY, reviews: [] });
    const rows = all(root, "ul.block-reviews__distribution > li.block-reviews__row");
    expect(rows).toHaveLength(5);
    expect(rows.map((row) => text(row.querySelector(".block-reviews__row-label")))).toEqual([
      "5-star",
      "4-star",
      "3-star",
      "2-star",
      "1-star",
    ]);
    const [first] = rows;
    expect(childClasses(first)).toEqual([
      "block-reviews__row-label",
      "meter",
      "block-reviews__row-count",
    ]);
    const label = first!.querySelector("span.block-reviews__row-label")!;
    expect(label.className).toBe("block-reviews__row-label text-default-body-small");
    expect(label.getAttribute("aria-hidden")).toBe("true");
    const meter = first!.querySelector(".meter.block-reviews__bar")!;
    expect(meter.classList.contains("meter--sm")).toBe(true);
    const named = meter.matches("[aria-label]") ? meter : meter.querySelector("[aria-label]")!;
    expect(named.getAttribute("aria-label")).toBe("5-star");
    expect(root.querySelector("[role='meter']")!.getAttribute("aria-valuenow")).toBe("70");
    const count = first!.querySelector("span.block-reviews__row-count")!;
    expect(count.hasAttribute("aria-hidden")).toBe(false);
    expect(rows.map((row) => text(row.querySelector(".block-reviews__row-count")))).toEqual([
      "90",
      "20",
      "10",
      "5",
      "3",
    ]);
    // No count line without a label, and no list column with nothing in it.
    expect(root.querySelector(".block-reviews__count, .block-reviews__main")).toBeNull();
    expectUntitled(root);
  });

  it("shows no summary without one", () => {
    const root = render(Reviews, { reviews: REVIEWS, action: slot("action") });
    expect(childClasses(root.querySelector(".block-reviews__body"))).toEqual([
      "block-reviews__main",
    ]);
    // The action is the summary's.
    expect(root.querySelector("[data-slot='action']")).toBeNull();
  });

  it("lists each review as an article: who, the badge, the rating, when, a heading and the body", () => {
    const root = render(Reviews, { title: "Reviews", reviews: REVIEWS });
    const items = all(root, ".block-reviews__main > ul.block-reviews__list > li.block-review");
    expect(items).toHaveLength(2);
    const article = items[0]!.querySelector(":scope > article.block-review__article")!;
    expect(childClasses(article)).toEqual([
      "block-review__header",
      "block-review__meta",
      "block-review__title",
      "block-review__body",
    ]);
    const author = article.querySelector(".block-review__header > .block-review__author")!;
    expect(author.classList.contains("avatar-label")).toBe(true);
    expect(text(author)).toContain("Vinny Rossi");
    expect(text(author)).toContain("Design lead");
    const badge = article.querySelector(".block-review__header > .tag.block-review__badge")!;
    expect(classes(badge)).toEqual(expect.arrayContaining(["tag--neutral", "tag--sm"]));
    expect(text(badge)).toBe("Verified");
    const meta = article.querySelector(".block-review__meta")!;
    expect(meta.querySelector(".block-reviews__stars .rating-group--sm")).not.toBeNull();
    const time = meta.querySelector("time.block-review__date")!;
    expect(time.className).toBe("block-review__date text-default-body-small");
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(text(time)).toBe("3 March 2026");
    const title = article.querySelector("h3.block-review__title")!;
    expect(title.className).toBe("block-review__title text-strong-body-large");
    const body = article.querySelector("div.block-review__body")!;
    expect(body.className).toBe("block-review__body text-default-body-medium");
    expect([...body.children].map((el) => el.tagName)).toEqual(["P"]);
    expect(text(body)).toBe("We changed the tokens once.");
    // No badge, date or title: none drawn. The rating is said to the nearest half.
    const plain = items[1]!.querySelector("article")!;
    expect(childClasses(plain)).toEqual([
      "block-review__header",
      "block-review__meta",
      "block-review__body",
    ]);
    expect(plain.querySelector(".tag, time")).toBeNull();
    expect(ratingWords(root)).toEqual(["5 out of 5 stars", "3.5 out of 5 stars"]);
  });

  it("takes another scale and other words for its labels", () => {
    const root = render(Reviews, {
      summary: { average: 8.25, count: 4, distribution: [3, 1] },
      reviews: [{ author: { name: "Carmela" }, rating: 9, body: "Great." }],
      max: 10,
      ratingLabel: "{rating} of {max}",
      distributionLabel: "Score {stars}",
    });
    expect(ratingWords(root)).toEqual(["8.3 of 10", "9 of 10"]);
    expect(
      all(root.querySelector(".block-reviews__stars")!, part("rating-group", "item")),
    ).toHaveLength(10);
    const labels = all(root, ".block-reviews__row-label").map(text);
    expect(labels).toHaveLength(10);
    expect(labels.slice(0, 2)).toEqual(["Score 10", "Score 9"]);
  });

  it("places an action in the summary and a footer under the list", () => {
    const root = render(Reviews, {
      summary: SUMMARY,
      reviews: REVIEWS,
      layout: "split",
      align: "start",
      action: slot("action"),
      footer: slot("footer"),
      noReviews: slot("noReviews"),
    });
    expect(classes(root)).toEqual(
      expect.arrayContaining(["block-reviews--split", "block-reviews--align-start"]),
    );
    expect(childClasses(root.querySelector(".block-reviews__summary"))).toEqual([
      "block-reviews__score",
      "block-reviews__distribution",
      "block-reviews__action",
    ]);
    expect(root.querySelector(".block-reviews__action > [data-slot='action']")).not.toBeNull();
    expect(childClasses(root.querySelector(".block-reviews__main"))).toEqual([
      "block-reviews__list",
      "block-reviews__footer",
    ]);
    expect(root.querySelector(".block-reviews__footer > [data-slot='footer']")).not.toBeNull();
    // Reviews present: noReviews renders nothing.
    expect(root.querySelector("[data-slot='noReviews'], .block-reviews__empty")).toBeNull();
  });

  it("shows noReviews in place of an empty list", () => {
    const root = render(Reviews, { reviews: [], noReviews: slot("noReviews") });
    expect(childClasses(root.querySelector(".block-reviews__main"))).toEqual([
      "block-reviews__empty",
    ]);
    expect(root.querySelector(".block-reviews__empty > [data-slot='noReviews']")).not.toBeNull();
    unmount(app!);
    target!.remove();
    const footed = render(Reviews, { reviews: [], footer: slot("footer") });
    expect(childClasses(footed.querySelector(".block-reviews__main"))).toEqual([
      "block-reviews__footer",
    ]);
    unmount(app!);
    target!.remove();
    const nothing = render(Reviews, { reviews: [] });
    expect(nothing.querySelector(".block-reviews__main")).toBeNull();
  });

  it("sets its title at headingLevel, each review's one below, and takes a name, a tone and a host", () => {
    const root = render(Reviews, {
      title: "Reviews",
      headingLevel: 3,
      reviews: REVIEWS,
      as: "article",
      tone: "inverse",
      class: "mine",
      "aria-label": "Customer reviews",
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Customer reviews");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector("h3.section-header__title")).not.toBeNull();
    expect(root.querySelector("h4.block-review__title")).not.toBeNull();
    unmount(app!);
    target!.remove();
    const untitled = render(Reviews, { reviews: REVIEWS });
    expect(untitled.querySelector("h2.block-review__title")).not.toBeNull();
  });
});

// ── Bound state ─────────────────────────────────────────────────────────────

describe("bound state", () => {
  const bound = (name: string) => text(target!.querySelector(`[data-bound="${name}"]`));
  const set = (name: string) => press(target!.querySelector(`[data-set="${name}"]`));
  const mountBound = () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(FormsBound, {
      target,
      props: {
        fields: FIELDS,
        topics: TOPICS,
        locations: PLACES,
        steps: STEPS,
        categories: CATEGORIES,
      },
    });
    flushSync();
  };

  it("reads and writes Contact's topic", () => {
    mountBound();
    const contact = target!.querySelector(".block-contact")!;
    expect(checkedSegment(contact)).toBe("Support");
    press(segment(contact, "Something else").querySelector("input") ?? segment(contact, "Other"));
    expect(bound("topic")).toBe("other");
    set("topic");
    expect(checkedSegment(contact)).toBe("Sales");
  });

  it("reads and writes Locations' selected", () => {
    mountBound();
    const locations = target!.querySelector(".block-locations")!;
    expect(pressedPlaces(locations)).toEqual(["Quay office"]);
    press(selectButtons(locations)[0]);
    expect(bound("selected")).toBe("harbour");
    set("selected");
    expect(pressedPlaces(locations)).toEqual([]);
  });

  it("reads and writes Wizard's step", () => {
    mountBound();
    const wizard = target!.querySelector(".block-wizard")!;
    expect(text(stepTitle(wizard))).toBe("Profile");
    press(forward(wizard));
    expect(bound("step")).toBe("review");
    set("step");
    expect(text(stepTitle(wizard))).toBe("Account");
    expect(selectedStep(wizard)).toBe("Account");
  });

  it("reads and writes CookieConsent's open and consent", async () => {
    mountBound();
    press(more(banner()!));
    await settle();
    expect(switchStates(dialog()!)).toEqual([true, true, false]);
    flip(dialog()!, 2);
    expect(JSON.parse(bound("consent"))).toEqual({
      necessary: true,
      analytics: true,
      marketing: true,
    });
    set("consent");
    expect(switchStates(dialog()!)).toEqual([true, false, true]);
    press(dialog()!.querySelector(".dialog__footer > button"));
    await settle();
    expect(bound("consentOpen")).toBe("false");
    expect(banner()).toBeNull();
    // Reopened, it shows the choices last saved.
    set("consentOpen");
    press(more(banner()!));
    await settle();
    expect(switchStates(dialog()!)).toEqual([true, false, true]);
  });
});

// ── The link override ───────────────────────────────────────────────────────

describe("the link override", () => {
  it("renders method, place and action links through the block's `link` snippet", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(FormsLinkOverride, {
      target,
      props: {
        methods: [{ title: "Email", action: { label: "Write", href: "#mail", onClick } }],
        locations: PLACES,
        actions: ACTIONS,
      },
    });
    flushSync();
    const routed = (selector: string) =>
      all(target!, selector).map((a) => {
        expect(a.hasAttribute("data-router")).toBe(true);
        expect(a.hasAttribute("data-block-link")).toBe(true);
        return a.getAttribute("href");
      });
    expect(routed(".block-contact__method-action > a")).toEqual(["#routed-mail"]);
    const mail = target.querySelector<HTMLElement>(".block-contact__method-action > a")!;
    expect(mail.classList.contains("btn--link")).toBe(true);
    expect(text(mail)).toBe("Write");
    mail.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(routed(".block-location__action > a")).toEqual(["#routed-harbour"]);
    // A detail's link is a plain anchor, never the override's.
    expect(target.querySelector("a.block-location__detail-link")!.hasAttribute("data-router")).toBe(
      false,
    );
    expect(routed(".block-status-page__actions > a")).toEqual([
      "#routed-home",
      "#routed-docs",
      "#routed-support",
    ]);
    const [home, , support] = all(target, ".block-status-page__actions > a");
    expect(classes(home)).toEqual(expect.arrayContaining(["btn--primary", "btn--lg"]));
    expect(support!.classList.contains("btn--link")).toBe(true);
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const html = (name: string): Spec => ({ html: `<div data-slot="${name}">${name}</div>` });
  // Props go to the server as JSON, so icons are names here: with no icon set
  // registered, an icon draws nothing on either side.
  const CASES: {
    name: string;
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      name: "Contact",
      block: "Contact",
      component: Contact,
      props: {
        title: "Contact",
        fields: [...FIELDS, { ...SIZE, defaultValue: "m" }],
        topics: TOPICS,
        methods: METHODS.map((method) => ({ ...method, icon: method.icon && "check" })),
        honeypot: "website",
        submitLabel: "Send",
        errors: { email: "That address bounced." },
      },
      snippets: { media: html("media"), captcha: html("captcha"), note: html("note") },
    },
    {
      name: "Contact, sent",
      block: "Contact",
      component: Contact,
      props: {
        layout: "cards",
        fields: FIELDS,
        status: "success",
        successTitle: "Sent",
        submitLabel: "Send",
      },
      snippets: { successMessage: html("successMessage") },
    },
    {
      name: "ContactDialog",
      block: "ContactDialog",
      component: ContactDialog,
      props: { title: "Talk to us", fields: FIELDS, submitLabel: "Send" },
    },
    {
      name: "Locations",
      block: "Locations",
      component: Locations,
      props: { title: "Offices", locations: PLACES, selectable: true, defaultSelected: "quay" },
      snippets: { map: html("map") },
    },
    {
      name: "Wizard",
      block: "Wizard",
      component: Wizard,
      props: { title: "Sign up", steps: STEPS, defaultStep: "profile", ...LABELS },
      snippets: { stepContent: { field: "content" }, footer: html("footer") },
    },
    {
      name: "CookieConsent",
      block: "CookieConsent",
      component: CookieConsent,
      props: { title: "Cookies", categories: CATEGORIES, ...CONSENT_TEXT },
      snippets: { message: html("message") },
    },
    {
      name: "CookieConsent as a dialog",
      block: "CookieConsent",
      component: CookieConsent,
      props: { variant: "dialog", title: "Cookies", categories: CATEGORIES, ...CONSENT_TEXT },
      snippets: { message: html("message") },
    },
    {
      name: "CookieConsent, closed",
      block: "CookieConsent",
      component: CookieConsent,
      props: { defaultOpen: false, categories: CATEGORIES, ...CONSENT_TEXT },
      snippets: { message: html("message") },
    },
    {
      name: "StatusPage",
      block: "StatusPage",
      component: StatusPage,
      props: {
        title: "Page not found",
        code: "404",
        status: "error",
        layout: "split",
        actions: ACTIONS,
      },
      snippets: { media: html("media"), children: html("children") },
    },
    {
      name: "Reviews",
      block: "Reviews",
      component: Reviews,
      props: {
        title: "Reviews",
        summary: SUMMARY,
        summaryLabel: "Based on 128 reviews",
        reviews: REVIEWS,
      },
      snippets: { action: html("action"), footer: html("footer") },
    },
  ];
  // The ones whose markup is the same once mounted. A `dialog` CookieConsent
  // opens: see the tests below.
  const STABLE = CASES.filter((entry) => !/dialog|closed|ContactDialog/.test(entry.name));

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
   * Markup less what zag rewrites once its machine starts: inline styles (the
   * measured indicator's variables), the `data-ssr` flag it drops, and what
   * `extra` names.
   */
  const normalized = (source: string, extra: string[] = []) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = source.replace(/<!--[\s\S]*?-->/g, "");
    for (const attribute of ["style", "data-ssr", ...extra]) {
      for (const el of scratch.querySelectorAll(`[${attribute}]`)) el.removeAttribute(attribute);
    }
    return scratch.innerHTML;
  };

  /** Hydrates a case's server markup, failing on any warning but a missing icon set. */
  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const index = CASES.findIndex((entry) => entry.name === name);
    const { component, props, snippets } = CASES[index]!;
    target = document.createElement("div");
    target.innerHTML = bodies[index]!;
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.firstElementChild as HTMLElement | null;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(component, {
        target,
        props: { ...props, ...clientSnippets(snippets), ...extra },
      });
      flushSync();
      await settle();
      // The package has no icon set to register (they're the app's optional
      // peers), so the glyphs warn on both sides alike; anything else fails.
      const unregistered = /no icon set registered/;
      expect(warn.mock.calls.map(String).filter((call) => !unregistered.test(call))).toEqual([]);
      expect(error.mock.calls.map(String)).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    // Adopted, not rebuilt.
    if (root) expect(target.firstElementChild).toBe(root);
    return { root: root!, before };
  }

  it.each(STABLE.map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      // A library field names its help or its error as its description once
      // it has found it in the page, which is after it mounts.
      const late = name.startsWith("Contact") ? ["aria-describedby"] : [];
      expect(normalized(target!.innerHTML, late)).toBe(normalized(before, late));
    },
  );

  it("renders nothing that waits for the page on the server", () => {
    // The dialogs: a closed ContactDialog is its trigger's place alone, a
    // `dialog` CookieConsent and a closed one nothing at all.
    for (const name of ["ContactDialog", "CookieConsent as a dialog", "CookieConsent, closed"]) {
      expect(
        body(name)
          .replace(/<!--[\s\S]*?-->/g, "")
          .trim(),
      ).toBe("");
    }
    expect(body("CookieConsent")).not.toContain('data-scope="dialog"');
    expect(body("CookieConsent")).toContain('role="region"');
    // The Wizard's live region is empty. The step ahead is marked unreachable
    // already: that is markup, not something the page has to wait for.
    expect(body("Wizard")).toMatch(/<p class="block-wizard__status" role="status"><\/p>/);
    expect(body("Wizard").match(/aria-disabled="true"/g)).toHaveLength(1);
    // The stars are inert in server markup too.
    expect(body("Reviews")).toMatch(/<span class="block-reviews__stars" aria-hidden="true" inert/);
  });

  it("hydrates a Wizard without a warning, its steps ahead marked by the server", async () => {
    const { root, before } = await hydrated("Wizard");
    expect(normalized(target!.innerHTML)).toBe(normalized(before));
    expect(triggers(root).map((t) => t.getAttribute("aria-disabled"))).toEqual([
      null,
      null,
      "true",
    ]);
    expect(live(root).textContent).toBe("");
    press(forward(root));
    expect(live(root).textContent).toBe("Step 3 of 3: Review");
    expect(text(root.querySelector(".block-wizard__content"))).toBe("Review fields");
  });

  it("opens a `dialog` CookieConsent once hydrated, and leaves a closed one closed", async () => {
    await hydrated("CookieConsent as a dialog");
    expect(dialog()).not.toBeNull();
    expect(dialog()!.querySelector(".block-cookie-consent--dialog")).not.toBeNull();
    unmount(app!);
    app = undefined;
    target!.remove();
    document.body.innerHTML = "";
    await hydrated("CookieConsent, closed");
    expect(dialog()).toBeNull();
    expect(banner()).toBeNull();
  });

  it("is interactive once hydrated", async () => {
    const onContactSubmit = vi.fn();
    const contact = await hydrated("Contact", { onContactSubmit });
    submit(contact.root);
    expect(fieldError(contact.root, "name")).toBe("This field is required.");
    expect(document.activeElement).toBe(control(contact.root, "name"));
    fill(contact.root, VALID);
    submit(contact.root);
    expect(onContactSubmit).toHaveBeenCalledOnce();
    expect(onContactSubmit.mock.lastCall![0].elapsedMs).toBeGreaterThanOrEqual(0);
    unmount(app!);
    app = undefined;
    target!.remove();

    const locations = await hydrated("Locations");
    press(selectButtons(locations.root)[0]);
    expect(pressedPlaces(locations.root)).toEqual(["Harbour studio"]);
    unmount(app!);
    app = undefined;
    target!.remove();

    const consent = await hydrated("CookieConsent");
    press(more(consent.root));
    await settle();
    expect(dialog()!.classList.contains("block-cookie-consent__preferences")).toBe(true);
  });
});
