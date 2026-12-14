// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, DirectionProvider } from "@ui-organized/react";
import type { BlockContactSubmission } from "@ui-organized/blocks-core";
import {
  Contact,
  ContactDialog,
  type ContactField,
  type ContactMethod,
  type ContactTopics,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The topics are a zag segment group, which finds its inputs by escaped id and
// measures its indicator; jsdom has neither CSS.escape nor ResizeObserver.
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
  vi.useRealTimers();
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

/** Type into a field as a reader would: React hears the native input event. */
async function type(root: ParentNode, name: string, text: string) {
  const control = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `input[name="${name}"], textarea[name="${name}"]`,
  )!;
  const proto =
    control instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const setValue = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
  await act(async () => {
    setValue.call(control, text);
    control.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit(root: ParentNode) {
  const button = root.querySelector<HTMLButtonElement>(".block-contact__submit button")!;
  await act(async () => button.click());
}

/** Pick a topic by its text, as a click on its label does. */
async function pick(root: ParentNode, label: string) {
  const segment = [...root.querySelectorAll<HTMLElement>(".segmented__item")].find(
    (item) => item.textContent === label,
  );
  if (!segment) throw new Error(`no topic "${label}"`);
  const radio = segment.querySelector<HTMLInputElement>("input")!;
  await act(async () => radio.focus());
  await act(async () => radio.click());
}

const control = (root: ParentNode, name: string) =>
  root.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `input[name="${name}"], textarea[name="${name}"]`,
  )!;
const errorOf = (root: ParentNode, name: string) =>
  root.querySelector(`[data-contact-field="${name}"] .field-error`)?.textContent ?? null;

const Mail = (props: Record<string, unknown>) => <svg data-icon="mail" {...props} />;

const FIELDS: ContactField[] = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", required: true, width: "half" },
  { name: "phone", label: "Phone", type: "tel", description: "Only if you want a call." },
  {
    name: "message",
    label: "Message",
    type: "textarea",
    required: true,
    placeholder: "How can we help?",
  },
];

const TOPICS: ContactTopics = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
  ],
};

const METHODS: ContactMethod[] = [
  {
    icon: Mail,
    title: "Email",
    description: "We reply within a day.",
    action: { label: "hello@example.com", href: "mailto:hello@example.com" },
  },
  { id: "call", title: "Phone", action: { label: "+1 555 0100", href: "tel:+15550100" } },
];

async function fill(root: ParentNode) {
  await type(root, "name", "  Rowan Hale ");
  await type(root, "email", "rowan@example.com");
  await type(root, "message", "Hello there\n");
}

/** A router's link, as a caller would hand it to `renderLink`. */
function RouterLink({ to, children, ...rest }: { to: string; children?: React.ReactNode }) {
  return (
    <a data-router="" href={to} {...rest}>
      {children}
    </a>
  );
}

describe("Contact", () => {
  it("renders a titled section, the intro beside the form", async () => {
    const { el } = await render(
      <Contact
        eyebrow="Contact"
        title="Talk to us"
        description="We read everything."
        fields={FIELDS}
        methods={METHODS}
        media={<img src="office.jpg" alt="" />}
        submitLabel="Send message"
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-contact block-contact--split block-contact--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const layout = section.querySelector(".block-section__inner > .block-contact__layout")!;
    expect([...layout.children].map((child) => child.className)).toEqual([
      "block-contact__intro",
      "block-contact__panel",
    ]);
    const intro = layout.firstElementChild!;
    expect([...intro.children].map((child) => child.className.split(" ")[0])).toEqual([
      "section-header",
      "block-contact__methods",
      "block-contact__media",
    ]);

    const form = layout.querySelector("form")!;
    expect(form.className).toBe("block-contact__form");
    expect(form.noValidate).toBe(true);
    expect([...form.children].map((child) => child.className)).toEqual([
      "block-contact__fields",
      "block-contact__submit",
    ]);
    const cells = [...form.querySelectorAll(".block-contact__field")];
    expect(cells.map((cell) => cell.className)).toEqual([
      "block-contact__field block-contact__field--half",
      "block-contact__field block-contact__field--half",
      "block-contact__field block-contact__field--full",
      "block-contact__field block-contact__field--full",
    ]);
    expect(cells.map((cell) => cell.getAttribute("data-contact-field"))).toEqual([
      "name",
      "email",
      "phone",
      "message",
    ]);
    const button = form.querySelector<HTMLButtonElement>(".block-contact__submit button")!;
    expect(button.type).toBe("submit");
    expect(button.textContent).toBe("Send message");
  });

  it("draws each field with the library's control, labelled and described", async () => {
    const { el } = await render(
      <Contact
        fields={[
          ...FIELDS,
          {
            name: "size",
            label: "Team size",
            type: "select",
            placeholder: "Choose one",
            options: [
              { value: "s", label: "1 to 10" },
              { value: "l", label: "11 or more" },
            ],
          },
        ]}
        submitLabel="Send"
      />,
    );
    const name = control(el, "name") as HTMLInputElement;
    expect(name.type).toBe("text");
    expect(name.required).toBe(true);
    expect(name.autocomplete).toBe("name");
    expect(el.querySelector(`label[for="${name.id}"]`)!.textContent).toBe("Name");
    expect((control(el, "email") as HTMLInputElement).type).toBe("email");

    const phone = control(el, "phone") as HTMLInputElement;
    expect(phone.type).toBe("tel");
    const help = el.querySelector('[data-contact-field="phone"] .field__description')!;
    expect(help.textContent).toBe("Only if you want a call.");
    expect(phone.getAttribute("aria-describedby")).toContain(help.id);

    const message = control(el, "message");
    expect(message.tagName).toBe("TEXTAREA");
    expect(message.getAttribute("placeholder")).toBe("How can we help?");
    expect(message.getAttribute("data-resize")).toBe("vertical");

    const select = el.querySelector('[data-contact-field="size"]')!;
    expect(select.querySelector(".select-field__trigger")).not.toBe(null);
    expect(select.querySelector(".select-field__value")!.textContent).toBe("Choose one");
    expect(select.querySelector("select")!.getAttribute("name")).toBe("size");
  });

  it("orders stacked and cards as they read, and centres their headings", async () => {
    const { el, rerender } = await render(
      <Contact
        layout="stacked"
        title="Talk to us"
        fields={FIELDS}
        methods={METHODS}
        media={<img src="office.jpg" alt="" />}
        submitLabel="Send"
      />,
    );
    const children = () =>
      [...el.querySelector(".block-contact__layout")!.children].map((child) => child.className);
    expect(el.querySelector("section")!.className).toContain(
      "block-contact--stacked block-contact--align-center",
    );
    expect(children()).toEqual([
      "block-contact__intro",
      "block-contact__panel",
      "block-contact__methods",
    ]);
    // Media is the split layout's alone.
    expect(el.querySelector(".block-contact__media")).toBe(null);
    expect(el.querySelector(".section-header")!.className).toContain("section-header--center");

    await rerender(
      <Contact
        layout="cards"
        align="start"
        title="Talk to us"
        fields={FIELDS}
        methods={METHODS}
        submitLabel="Send"
      />,
    );
    expect(el.querySelector("section")!.className).toContain(
      "block-contact--cards block-contact--align-start",
    );
    expect(children()).toEqual([
      "block-contact__intro",
      "block-contact__methods",
      "block-contact__panel",
    ]);
  });

  it("lists the methods, each a heading under the title with its link", async () => {
    const { el, rerender } = await render(
      <Contact title="Talk to us" fields={[]} methods={METHODS} />,
    );
    // No fields: no form, and no panel for the intro to sit beside.
    expect(el.querySelector("form")).toBe(null);
    expect(el.querySelector(".block-contact__panel")).toBe(null);

    const items = [...el.querySelectorAll("ul.block-contact__methods > li.block-contact__method")];
    expect(items).toHaveLength(2);
    const [email, phone] = items;
    expect(email!.querySelector(".featured-icon.block-contact__method-icon")).not.toBe(null);
    expect(email!.querySelector(".featured-icon")!.className).toContain("featured-icon--md");
    const heading = email!.querySelector(".block-contact__method-title")!;
    expect(heading.tagName).toBe("H3");
    expect(heading.textContent).toBe("Email");
    expect(email!.querySelector(".block-contact__method-description")!.textContent).toBe(
      "We reply within a day.",
    );
    const link = email!.querySelector<HTMLAnchorElement>(".block-contact__method-action > a")!;
    expect(link.getAttribute("href")).toBe("mailto:hello@example.com");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(phone!.querySelector(".featured-icon")).toBe(null);
    expect(phone!.querySelector(".block-contact__method-description")).toBe(null);

    await rerender(
      <Contact layout="cards" headingLevel={3} title="Talk" fields={[]} methods={METHODS} />,
    );
    const card = el.querySelector("li.block-contact__method > .card.block-contact__card")!;
    expect(card.className).toContain("card--padding-none");
    expect(card.querySelector(".featured-icon")!.className).toContain("featured-icon--lg");
    expect(card.querySelector(".block-contact__method-title")!.tagName).toBe("H4");

    // Without a title the methods take the section's own level.
    await rerender(<Contact aria-label="Contact" fields={[]} methods={METHODS} />);
    expect(el.querySelector(".block-contact__method-title")!.tagName).toBe("H2");
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("follows a method's link through renderLink", async () => {
    const { el } = await render(
      <Contact
        fields={[]}
        methods={[{ title: "Help", action: { label: "Read the docs", href: "/docs" } }]}
        renderLink={(link) => <RouterLink to={link.href ?? ""} />}
      />,
    );
    const link = el.querySelector(".block-contact__method-action > a")!;
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.textContent).toBe("Read the docs");
  });

  it("shows what is wrong under each field, focuses the first, and submits nothing", async () => {
    const onContactSubmit = vi.fn();
    const { el } = await render(
      <Contact fields={FIELDS} submitLabel="Send" onContactSubmit={onContactSubmit} />,
    );
    await type(el, "email", "nope");
    await submit(el);

    expect(onContactSubmit).not.toHaveBeenCalled();
    expect(errorOf(el, "name")).toBe("This field is required.");
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");
    expect(errorOf(el, "phone")).toBe(null);
    expect(errorOf(el, "message")).toBe("This field is required.");

    const name = control(el, "name");
    expect(name.getAttribute("aria-invalid")).toBe("true");
    const error = el.querySelector('[data-contact-field="name"] .field-error')!;
    expect(name.getAttribute("aria-describedby")).toContain(error.id);
    expect(document.activeElement).toBe(name);
    expect(control(el, "phone").hasAttribute("aria-invalid")).toBe(false);

    // An error leaves when its field changes; the others stay.
    await type(el, "name", "R");
    expect(errorOf(el, "name")).toBe(null);
    expect(control(el, "name").hasAttribute("aria-invalid")).toBe(false);
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");

    // The next submit starts from the first field still wrong.
    await submit(el);
    expect(document.activeElement).toBe(control(el, "email"));
  });

  it("uses the caller's messages", async () => {
    const { el } = await render(
      <Contact
        fields={FIELDS}
        submitLabel="Send"
        messages={{ required: "Fill this in.", email: "That is not an address." }}
      />,
    );
    await type(el, "email", "nope");
    await submit(el);
    expect(errorOf(el, "name")).toBe("Fill this in.");
    expect(errorOf(el, "email")).toBe("That is not an address.");
  });

  it("hands over the trimmed values, the topic and the time on the page", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(10_000);
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const onTopicChange = vi.fn();
    const { el } = await render(
      <Contact
        fields={FIELDS}
        topics={TOPICS}
        onTopicChange={onTopicChange}
        honeypot="company_url"
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
      />,
    );
    const group = el.querySelector(".block-contact__topics .segmented")!;
    expect(group.getAttribute("aria-label")).toBe("What is this about?");
    expect(group.querySelector("[data-state='checked']")!.textContent).toBe("Sales");

    await pick(el, "Support");
    expect(onTopicChange).toHaveBeenCalledWith("support");
    await fill(el);
    vi.setSystemTime(14_500);
    await submit(el);

    expect(onContactSubmit).toHaveBeenCalledTimes(1);
    expect(onContactSubmit.mock.calls[0]![0]).toEqual({
      values: {
        name: "Rowan Hale",
        email: "rowan@example.com",
        phone: "",
        message: "Hello there",
        topic: "support",
      },
      trapped: false,
      elapsedMs: 4500,
    });
  });

  it("submits on Enter, through the form", async () => {
    const onContactSubmit = vi.fn();
    const { el } = await render(
      <Contact
        fields={[{ name: "email", label: "Email", type: "email" }]}
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
      />,
    );
    await type(el, "email", "a@b.co");
    await act(async () => el.querySelector("form")!.requestSubmit());
    expect(onContactSubmit).toHaveBeenCalledTimes(1);
  });

  it("follows a controlled topic", async () => {
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const onTopicChange = vi.fn();
    const ui = (topic: string) => (
      <Contact
        fields={[{ name: "note", label: "Note" }]}
        topics={{ ...TOPICS, name: "reason" }}
        topic={topic}
        onTopicChange={onTopicChange}
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
      />
    );
    const { el, rerender } = await render(ui("support"));
    const checked = () => el.querySelector(".segmented [data-state='checked']")!.textContent;
    expect(checked()).toBe("Support");
    await pick(el, "Sales");
    expect(onTopicChange).toHaveBeenCalledWith("sales");
    // Controlled: it stays where the caller has it.
    expect(checked()).toBe("Support");
    await rerender(ui("sales"));
    expect(checked()).toBe("Sales");
    await submit(el);
    expect(onContactSubmit.mock.calls[0]![0].values).toEqual({ note: "", reason: "sales" });
  });

  it("hides a honeypot from people, and reports a script that fills it", async () => {
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const { el } = await render(
      <Contact
        fields={FIELDS}
        honeypot="company_url"
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
      />,
    );
    const trap = el.querySelector<HTMLInputElement>(".block-contact__trap > input")!;
    expect(trap.name).toBe("company_url");
    expect(trap.tabIndex).toBe(-1);
    expect(trap.autocomplete).toBe("off");
    expect(trap.parentElement!.getAttribute("aria-hidden")).toBe("true");

    await fill(el);
    trap.value = "https://spam.example";
    await submit(el);
    // Reported, never dropped: what to do with it is the caller's.
    expect(onContactSubmit).toHaveBeenCalledTimes(1);
    expect(onContactSubmit.mock.calls[0]![0].trapped).toBe(true);
  });

  it("shows the caller's errors over its own, until the field changes", async () => {
    const ui = (errors?: Record<string, string>) => (
      <Contact fields={FIELDS} submitLabel="Send" errors={errors} />
    );
    const { el, rerender } = await render(ui({ email: "That address is blocked." }));
    expect(errorOf(el, "email")).toBe("That address is blocked.");
    expect(control(el, "email").getAttribute("aria-invalid")).toBe("true");

    // Over the block's own message for the same field.
    await submit(el);
    expect(errorOf(el, "name")).toBe("This field is required.");
    expect(errorOf(el, "email")).toBe("That address is blocked.");

    await type(el, "email", "other@example.com");
    expect(errorOf(el, "email")).toBe(null);
    // The same errors in a new object are not news.
    await rerender(ui({ email: "That address is blocked." }));
    expect(errorOf(el, "email")).toBe(null);
    // New errors are.
    await rerender(ui({ email: "Still blocked." }));
    expect(errorOf(el, "email")).toBe("Still blocked.");
  });

  it("disables the form and loads the button while submitting", async () => {
    const onContactSubmit = vi.fn();
    const { el } = await render(
      <Contact
        fields={FIELDS}
        topics={TOPICS}
        status="submitting"
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
      />,
    );
    for (const name of ["name", "email", "phone", "message"]) {
      expect(control(el, name).disabled, name).toBe(true);
    }
    expect(el.querySelector(".segmented")!.hasAttribute("data-disabled")).toBe(true);
    const button = el.querySelector(".block-contact__submit button")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(el.querySelector(".block-contact__alert")).toBe(null);
    await act(async () => el.querySelector("form")!.requestSubmit());
    expect(onContactSubmit).not.toHaveBeenCalled();
  });

  it("resets and moves focus to the message when it succeeds", async () => {
    const fields: ContactField[] = [
      { name: "name", label: "Name", defaultValue: "Rowan" },
      { name: "message", label: "Message", type: "textarea" },
    ];
    const ui = (status: "idle" | "submitting" | "success") => (
      <Contact
        fields={fields}
        topics={TOPICS}
        honeypot="trap"
        status={status}
        successTitle="Sent"
        successMessage="We will be in touch."
        errorTitle="Not sent"
        submitLabel="Send"
      />
    );
    const { el, rerender } = await render(ui("idle"));
    await type(el, "name", "Someone else");
    await type(el, "message", "Hello");
    await pick(el, "Support");
    el.querySelector<HTMLInputElement>(".block-contact__trap > input")!.value = "x";
    await rerender(ui("submitting"));
    expect(control(el, "message").value).toBe("Hello");

    await rerender(ui("success"));
    const alert = el.querySelector<HTMLElement>("form > .block-contact__alert")!;
    expect(alert).toBe(el.querySelector("form")!.firstElementChild);
    expect(alert.getAttribute("role")).toBe("status");
    expect(alert.tabIndex).toBe(-1);
    expect(alert.querySelector(".alert")!.className).toContain("alert--success");
    expect(alert.querySelector(".alert__title")!.textContent).toBe("Sent");
    expect(alert.querySelector(".alert__message")!.textContent).toBe("We will be in touch.");
    expect(document.activeElement).toBe(alert);

    expect(control(el, "name").value).toBe("Rowan");
    expect(control(el, "message").value).toBe("");
    expect(el.querySelector(".segmented [data-state='checked']")!.textContent).toBe("Sales");
    expect(el.querySelector<HTMLInputElement>(".block-contact__trap > input")!.value).toBe("");
    expect(control(el, "name").disabled).toBe(false);
  });

  it("keeps what was typed and raises an alert when it fails", async () => {
    const ui = (status: "idle" | "error") => (
      <Contact
        fields={FIELDS}
        status={status}
        successTitle="Sent"
        errorMessage={<>Try again in a minute.</>}
        submitLabel="Send"
      />
    );
    const { el, rerender } = await render(ui("idle"));
    await fill(el);
    await rerender(ui("error"));
    const wrapper = el.querySelector(".block-contact__alert")!;
    expect(wrapper.hasAttribute("role")).toBe(false);
    const alert = wrapper.querySelector(".alert")!;
    expect(alert.getAttribute("role")).toBe("alert");
    expect(alert.className).toContain("alert--error");
    // Only the parts given.
    expect(alert.querySelector(".alert__title")).toBe(null);
    expect(alert.querySelector(".alert__message")!.textContent).toBe("Try again in a minute.");
    expect(control(el, "email").value).toBe("rowan@example.com");
    expect(document.activeElement).not.toBe(wrapper);
  });

  it("shows no alert for a status it has no words for", async () => {
    const { el } = await render(<Contact fields={FIELDS} status="success" submitLabel="Send" />);
    expect(el.querySelector(".block-contact__alert")).toBe(null);
  });

  it("puts the captcha between the fields and the button, and the note under it", async () => {
    const { el } = await render(
      <Contact
        fields={FIELDS}
        topics={TOPICS}
        honeypot="trap"
        status="error"
        errorTitle="Not sent"
        captcha={<div id="captcha" />}
        note={<p>We never share your address.</p>}
        submitLabel="Send"
      />,
    );
    expect([...el.querySelector("form")!.children].map((child) => child.className)).toEqual([
      "block-contact__alert",
      "block-contact__topics",
      "block-contact__fields",
      "block-contact__trap",
      "block-contact__captcha",
      "block-contact__submit",
      "block-contact__note text-default-body-small",
    ]);
  });

  it("forwards its ref, swaps its host, and keeps the caller's props", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <Contact
        ref={ref}
        render={<div />}
        id="contact"
        className="mine"
        tone="inverse"
        aria-label="Contact us"
        title="Talk to us"
        fields={FIELDS}
        submitLabel="Send"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.id).toBe("contact");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    // Named by the caller, so the title doesn't name it too.
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("changes nothing under a right-to-left page but the direction it is told", () => {
    const ui = (
      <Contact
        title="Talk to us"
        fields={FIELDS}
        topics={TOPICS}
        methods={METHODS}
        submitLabel="Send"
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".block-contact__topics .segmented")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["split", "stacked", "cards"] as const) {
      const ui = (
        <Contact
          layout={layout}
          title="Talk to us"
          fields={[
            ...FIELDS,
            { name: "size", label: "Size", type: "select", options: [{ value: "s", label: "S" }] },
          ]}
          topics={TOPICS}
          methods={METHODS}
          honeypot="trap"
          status="success"
          successTitle="Sent"
          media={<img src="office.jpg" alt="" />}
          note={<p>Note</p>}
          submitLabel="Send"
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, layout).not.toHaveBeenCalled();
      // Shown from the start, so nothing to move focus to it for.
      expect(document.activeElement, layout).toBe(document.body);
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});

describe("ContactDialog", () => {
  const dialog = () => document.querySelector<HTMLElement>(".block-contact-dialog");

  it("renders its trigger alone until it is opened", async () => {
    const onOpenChange = vi.fn();
    const { el } = await render(
      <ContactDialog
        trigger={<Button intent="secondary">Contact us</Button>}
        title="Talk to us"
        description="We read everything."
        fields={FIELDS}
        submitLabel="Send"
        onOpenChange={onOpenChange}
      />,
    );
    const trigger = el.querySelector("button")!;
    expect(el.children).toHaveLength(1);
    expect(trigger.textContent).toBe("Contact us");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(dialog()).toBe(null);
    expect(document.querySelector("form")).toBe(null);

    await act(async () => trigger.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    const popup = dialog()!;
    expect(popup.className).toContain("dialog__popup--md");
    expect(popup.getAttribute("role")).toBe("dialog");
    const title = popup.querySelector(".block-contact-dialog__header > .dialog__title")!;
    expect(title.textContent).toBe("Talk to us");
    expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
    const description = popup.querySelector(
      ".block-contact-dialog__header > .dialog__description",
    )!;
    expect(description.textContent).toBe("We read everything.");
    expect(popup.getAttribute("aria-describedby")).toBe(description.id);
    expect(
      popup.querySelector(".block-contact-dialog__header + form.block-contact__form"),
    ).not.toBe(null);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await act(async () => popup.querySelector<HTMLButtonElement>(".dialog__close")!.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(dialog()).toBe(null);
  });

  it("validates and submits as Contact does, and never closes itself", async () => {
    const onContactSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const onOpenChange = vi.fn();
    const ui = (status: "idle" | "success") => (
      <ContactDialog
        defaultOpen
        title="Talk to us"
        fields={FIELDS}
        topics={TOPICS}
        status={status}
        successTitle="Sent"
        submitLabel="Send"
        onContactSubmit={onContactSubmit}
        onOpenChange={onOpenChange}
      />
    );
    const { rerender } = await render(ui("idle"));
    const popup = dialog()!;
    // No description: nothing for the dialog to be described by.
    expect(popup.querySelector(".dialog__description")).toBe(null);

    await submit(popup);
    expect(onContactSubmit).not.toHaveBeenCalled();
    expect(errorOf(popup, "name")).toBe("This field is required.");

    await fill(popup);
    await submit(popup);
    expect(onContactSubmit.mock.calls[0]![0].values).toMatchObject({
      name: "Rowan Hale",
      topic: "sales",
    });

    await rerender(ui("success"));
    expect(dialog()).not.toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(dialog()!.querySelector(".block-contact__alert"));
    expect(control(dialog()!, "name").value).toBe("");
  });

  it("follows a controlled open, and starts each opening fresh", async () => {
    const ui = (open: boolean) => (
      <ContactDialog open={open} title="Talk to us" fields={FIELDS} submitLabel="Send" />
    );
    const { rerender } = await render(ui(true));
    await type(dialog()!, "name", "Rowan");
    await act(async () => dialog()!.querySelector<HTMLButtonElement>(".dialog__close")!.click());
    // Controlled: it stays until the caller closes it.
    expect(dialog()).not.toBe(null);
    await rerender(ui(false));
    expect(dialog()).toBe(null);
    await rerender(ui(true));
    expect(control(dialog()!, "name").value).toBe("");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <ContactDialog
        trigger={<Button>Contact us</Button>}
        title="Talk to us"
        fields={FIELDS}
        submitLabel="Send"
      />
    );
    host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.appendChild(host);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      const root = hydrateRoot(host, ui);
      unmount = () => root.unmount();
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
