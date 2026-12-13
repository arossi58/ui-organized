// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import type { BlockSettingsStatus } from "@ui-organized/blocks-core";
import { SettingsSection, type SettingsSectionProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const MESSAGES = { dirty: "Unsaved changes", saved: "Saved", error: "Couldn't save" };

const buttons = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLButtonElement>(".block-settings-section__buttons > button"),
];
const polite = (root: ParentNode) =>
  root.querySelector<HTMLElement>('.block-settings-section__status[role="status"]')!;
const assertive = (root: ParentNode) =>
  root.querySelector<HTMLElement>('.block-settings-section__status[role="alert"]')!;

const saving = (props: Partial<SettingsSectionProps> = {}) => (
  <SettingsSection
    title="Profile"
    saveLabel="Save changes"
    resetLabel="Cancel"
    statusMessages={MESSAGES}
    {...props}
  >
    <input name="name" defaultValue="Rowan" />
  </SettingsSection>
);

describe("SettingsSection", () => {
  it("renders a section named by its title, its heading before its controls", async () => {
    const { el } = await render(
      <SettingsSection
        title="Profile"
        description="How you appear to the team."
        actions={<span data-tag="">On</span>}
      >
        <input name="name" />
      </SettingsSection>,
    );
    const section = el.firstElementChild!;
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toBe(
      "block-settings-section block-settings-section--default block-settings-section--side",
    );
    const layout = section.firstElementChild!;
    expect(section.children).toHaveLength(1);
    expect(layout.tagName).toBe("DIV");
    expect(layout.className).toBe("block-settings-section__layout");
    expect([...layout.children].map((child) => child.className)).toEqual([
      "block-settings-section__header",
      "block-settings-section__main",
    ]);

    const header = layout.firstElementChild!;
    expect([...header.children].map((child) => child.className)).toEqual([
      "block-settings-section__heading",
      "block-settings-section__actions",
    ]);
    const title = header.querySelector(".block-settings-section__title")!;
    expect(title.tagName).toBe("H2");
    expect(title.className).toBe("block-settings-section__title text-strong-heading-small");
    expect(title.textContent).toBe("Profile");
    expect(section.getAttribute("aria-labelledby")).toBe(title.id);
    const description = header.querySelector("p.block-settings-section__description")!;
    expect(description.className).toBe(
      "block-settings-section__description text-default-body-medium",
    );
    expect(description.textContent).toBe("How you appear to the team.");
    expect(header.querySelector(".block-settings-section__actions > [data-tag]")).not.toBe(null);

    const main = layout.lastElementChild!;
    expect(main.tagName).toBe("DIV");
    // No save label and no footer: no footer at all, and no live regions.
    expect([...main.children].map((child) => child.className)).toEqual([
      "block-settings-section__controls",
    ]);
    expect(main.querySelector(".block-settings-section__controls > input")).not.toBe(null);
    expect(el.querySelector("[role=status], [role=alert]")).toBe(null);
  });

  it("renders only the parts it is given", async () => {
    const { el } = await render(<SettingsSection title="Empty" headingLevel={3} />);
    const header = el.querySelector(".block-settings-section__header")!;
    expect([...header.children].map((child) => child.className)).toEqual([
      "block-settings-section__heading",
    ]);
    expect(header.querySelector(".block-settings-section__heading")!.children).toHaveLength(1);
    expect(header.querySelector(".block-settings-section__title")!.tagName).toBe("H3");
    expect(el.querySelector(".block-settings-section__main")!.children).toHaveLength(0);
  });

  it("draws card and danger in a Card, and names each variant and layout", async () => {
    const { el, rerender } = await render(
      <SettingsSection title="Profile" variant="card" layout="stacked" />,
    );
    expect(el.firstElementChild!.className).toBe(
      "block-settings-section block-settings-section--card block-settings-section--stacked",
    );
    const card = el.querySelector("section > .block-settings-section__layout")!;
    expect(card.classList.contains("card")).toBe(true);
    expect(card.classList.contains("card--padding-none")).toBe(true);
    expect(card.firstElementChild!.className).toBe("block-settings-section__header");

    await rerender(<SettingsSection title="Delete" variant="danger" />);
    expect(el.firstElementChild!.className).toBe(
      "block-settings-section block-settings-section--danger block-settings-section--side",
    );
    expect(el.querySelector(".block-settings-section__layout.card")).not.toBe(null);
  });

  it("shows the save footer only with a save label", async () => {
    const { el, rerender } = await render(saving({ status: "dirty" }));
    const footer = el.querySelector(
      ".block-settings-section__controls + .block-settings-section__footer",
    )!;
    expect([...footer.children].map((child) => child.className)).toEqual([
      "block-settings-section__note",
      "block-settings-section__buttons",
    ]);
    const [reset, save] = buttons(el);
    expect(buttons(el)).toHaveLength(2);
    expect(reset!.textContent).toBe("Cancel");
    expect(reset!.type).toBe("button");
    expect(reset!.classList.contains("btn--secondary")).toBe(true);
    expect(save!.textContent).toBe("Save changes");
    expect(save!.type).toBe("button");
    expect(save!.classList.contains("btn--primary")).toBe(true);

    // No reset label, no reset button.
    await rerender(saving({ status: "dirty", resetLabel: undefined }));
    expect(buttons(el).map((button) => button.textContent)).toEqual(["Save changes"]);

    // A reset label alone is not a footer.
    await rerender(saving({ saveLabel: undefined }));
    expect(el.querySelector(".block-settings-section__footer")).toBe(null);
  });

  it("disables and loads its buttons by status", async () => {
    const state = (el: HTMLElement) => {
      const [reset, save] = buttons(el);
      return {
        reset: reset!.disabled,
        save: save!.disabled,
        busy: save!.getAttribute("aria-busy") === "true",
      };
    };
    const { el, rerender } = await render(saving());
    // `idle` by default: nothing to save, nothing to put back.
    expect(state(el)).toEqual({ reset: true, save: true, busy: false });
    const expected: Record<BlockSettingsStatus, ReturnType<typeof state>> = {
      idle: { reset: true, save: true, busy: false },
      dirty: { reset: false, save: false, busy: false },
      // Busy, not disabled, so the button keeps its focus.
      saving: { reset: true, save: false, busy: true },
      saved: { reset: true, save: false, busy: false },
      error: { reset: false, save: false, busy: false },
    };
    for (const [status, want] of Object.entries(expected)) {
      await rerender(saving({ status: status as BlockSettingsStatus }));
      expect(state(el), status).toEqual(want);
    }
  });

  it("reports a save and a reset, and neither when there is nothing to do", async () => {
    const onSettingsSave = vi.fn();
    const onSettingsReset = vi.fn();
    const ui = (status: BlockSettingsStatus) => saving({ status, onSettingsSave, onSettingsReset });
    const { el, rerender } = await render(ui("dirty"));
    const [reset, save] = buttons(el);
    await act(async () => save!.click());
    expect(onSettingsSave).toHaveBeenCalledTimes(1);
    expect(onSettingsSave).toHaveBeenCalledWith();
    await act(async () => reset!.click());
    expect(onSettingsReset).toHaveBeenCalledTimes(1);
    expect(onSettingsReset).toHaveBeenCalledWith();

    // While it saves, the button is busy and a second press reports nothing.
    await rerender(ui("saving"));
    await act(async () => buttons(el)[1]!.click());
    expect(onSettingsSave).toHaveBeenCalledTimes(1);

    // After a failure, the same button tries again.
    await rerender(ui("error"));
    await act(async () => buttons(el)[1]!.click());
    expect(onSettingsSave).toHaveBeenCalledTimes(2);
  });

  it("says each status in a live region that is there from the start", async () => {
    const { el, rerender } = await render(saving());
    const note = el.querySelector(".block-settings-section__note")!;
    expect([...note.children].map((child) => [child.tagName, child.className])).toEqual([
      ["P", "block-settings-section__status text-default-body-small"],
      [
        "P",
        "block-settings-section__status block-settings-section__status--error text-default-body-small",
      ],
    ]);
    // Empty at first, so a line is news when it arrives.
    expect(polite(el).textContent).toBe("");
    expect(assertive(el).textContent).toBe("");
    const regions = [polite(el), assertive(el)];

    const lines: Record<BlockSettingsStatus, [string, string]> = {
      dirty: ["Unsaved changes", ""],
      saving: ["", ""],
      saved: ["Saved", ""],
      error: ["", "Couldn't save"],
      idle: ["", ""],
    };
    for (const [status, [quiet, loud]] of Object.entries(lines)) {
      await rerender(saving({ status: status as BlockSettingsStatus }));
      expect(polite(el).textContent, status).toBe(quiet);
      expect(assertive(el).textContent, status).toBe(loud);
      // The same two elements throughout: a region that was replaced says nothing.
      expect([polite(el), assertive(el)], status).toEqual(regions);
    }

    // There are no default words: without a message a status says nothing.
    await rerender(saving({ status: "error", statusMessages: { dirty: "Unsaved changes" } }));
    expect(assertive(el).textContent).toBe("");
    await rerender(saving({ status: "dirty", statusMessages: undefined }));
    expect(polite(el).textContent).toBe("");
  });

  it("wraps the controls and footer in a form when asked, so Enter saves", async () => {
    const onSettingsSave = vi.fn();
    const ui = (status: BlockSettingsStatus) => saving({ form: true, status, onSettingsSave });
    const { el, rerender } = await render(ui("dirty"));
    const form = el.querySelector<HTMLFormElement>("form.block-settings-section__main")!;
    expect(form.noValidate).toBe(true);
    expect([...form.children].map((child) => child.className)).toEqual([
      "block-settings-section__controls",
      "block-settings-section__footer",
    ]);
    const [reset, save] = buttons(el);
    expect(save!.type).toBe("submit");
    // Never a submit: Enter must not cancel.
    expect(reset!.type).toBe("button");

    const submitted = new Event("submit", { bubbles: true, cancelable: true });
    await act(async () => {
      form.dispatchEvent(submitted);
    });
    expect(submitted.defaultPrevented).toBe(true);
    expect(onSettingsSave).toHaveBeenCalledTimes(1);
    await act(async () => save!.click());
    expect(onSettingsSave).toHaveBeenCalledTimes(2);

    // With nothing to save, or a save running, a submit reports nothing.
    for (const status of ["idle", "saving"] as const) {
      await rerender(ui(status));
      await act(async () => form.requestSubmit());
      expect(onSettingsSave, status).toHaveBeenCalledTimes(2);
    }
  });

  it("starts the footer with the caller's note, before the status", async () => {
    const { el, rerender } = await render(
      saving({ status: "dirty", footer: <p>Changes apply to everyone.</p> }),
    );
    const note = el.querySelector(".block-settings-section__note")!;
    expect([...note.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-settings-section__footer-content",
      "block-settings-section__status",
      "block-settings-section__status",
    ]);
    expect(note.firstElementChild!.className).toBe(
      "block-settings-section__footer-content text-default-body-small",
    );
    expect(note.firstElementChild!.textContent).toBe("Changes apply to everyone.");

    // A footer alone is a footer too, with no buttons and no live regions.
    await rerender(<SettingsSection title="Plan" footer={<a href="/plans">Compare plans</a>} />);
    const footer = el.querySelector(".block-settings-section__footer")!;
    expect([...footer.children].map((child) => child.className)).toEqual([
      "block-settings-section__note",
    ]);
    expect(footer.querySelector(".block-settings-section__footer-content > a")).not.toBe(null);
    expect(el.querySelector("[role=status], [role=alert]")).toBe(null);
  });

  it("gives a danger section its action in the footer, and no save footer", async () => {
    const { el } = await render(
      <SettingsSection
        variant="danger"
        title="Delete this workspace"
        description="This can't be undone."
        saveLabel="Save"
        resetLabel="Cancel"
        status="dirty"
        statusMessages={MESSAGES}
        footer={<button type="button">Delete workspace</button>}
      />,
    );
    expect(el.querySelector(".block-settings-section__buttons")).toBe(null);
    expect(el.querySelector(".block-settings-section__status")).toBe(null);
    expect(el.querySelector(".block-settings-section__footer-content > button")!.textContent).toBe(
      "Delete workspace",
    );
  });

  it("forwards its ref, swaps its host, and keeps the caller's props", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <SettingsSection
        ref={ref}
        render={<div />}
        id="profile"
        className="mine"
        data-testid="x"
        aria-label="Your profile"
        title="Profile"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.id).toBe("profile");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("block-settings-section")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("x");
    // Named by the caller, so the title doesn't name it too.
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("Your profile");
  });

  it("renders the same markup under a right-to-left page", () => {
    const ui = saving({ variant: "card", status: "dirty", form: true, footer: <p>Note</p> });
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    // Nothing in it is told a direction: the page's own `dir` does the rest.
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const cases: Partial<SettingsSectionProps>[] = [
      {},
      { variant: "card", status: "dirty", form: true, footer: <p>Note</p> },
      { variant: "card", layout: "stacked", status: "error", actions: <span>On</span> },
      { variant: "danger", footer: <button type="button">Delete</button> },
    ];
    for (const props of cases) {
      const ui = saving({ description: "A line.", ...props });
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, JSON.stringify(Object.keys(props))).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
