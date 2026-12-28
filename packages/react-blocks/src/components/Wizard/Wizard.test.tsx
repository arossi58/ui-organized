// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Wizard, type WizardProps, type WizardStep } from "../../index.js";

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

const STEPS: WizardStep[] = [
  { id: "account", title: "Account", content: <input name="email" /> },
  {
    id: "profile",
    title: "Profile",
    description: "Tell us who you are.",
    optional: true,
    content: <input name="name" />,
  },
  { id: "review", title: "Review", content: <p>Check it over.</p> },
];

const LABELS = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Finish" };

const wizard = (props: Partial<WizardProps> & { ref?: React.Ref<HTMLElement> } = {}) => (
  <Wizard title="Set up your account" steps={STEPS} {...LABELS} {...props} />
);

const buttons = (el: Element) =>
  [...el.querySelectorAll(".block-wizard__buttons button")].map((button) => button.textContent);
const forward = (el: Element) => el.querySelector<HTMLButtonElement>("button[type='submit']")!;
const backButton = (el: Element) =>
  el.querySelector<HTMLButtonElement>(".block-wizard__buttons button[type='button']");
const stepTitle = (el: Element) => el.querySelector<HTMLElement>(".block-wizard__step-title")!;
const status = (el: Element) => el.querySelector(".block-wizard__status")!.textContent;
const triggers = (el: Element) => [...el.querySelectorAll<HTMLElement>(".steps__trigger")];
const click = (target: HTMLElement) => act(async () => target.click());
/** Submit the form as Enter in a field does. */
const submit = (el: Element) =>
  act(async () => {
    el.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });

describe("Wizard", () => {
  it("renders a titled section over the indicator and the first step's form", async () => {
    const { el } = await render(wizard({ description: "Three short steps." }));
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-wizard block-wizard--stacked block-wizard--align-start block-wizard--linear",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const body = section.querySelector(".block-wizard__layout > .block-wizard__body")!;
    expect([...body.children].map((child) => `${child.tagName}.${child.className}`)).toEqual([
      "DIV.block-wizard__steps",
      "FORM.block-wizard__form",
      "P.block-wizard__status",
    ]);
    const form = body.querySelector("form")!;
    expect(form.noValidate).toBe(true);
    expect([...form.children].map((child) => child.className)).toEqual([
      "block-wizard__step",
      "block-wizard__content",
      "block-wizard__footer",
    ]);
    // Only the current step's fields are in the document.
    expect(form.querySelector("input[name='email']")).not.toBeNull();
    expect(form.querySelector("input[name='name']")).toBeNull();
  });

  it("titles the step one level below the section, focusable but out of the tab order", async () => {
    const { el } = await render(wizard({ defaultStep: "profile" }));
    const heading = stepTitle(el);
    expect(heading.tagName).toBe("H3");
    expect(heading.textContent).toBe("Profile");
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(el.querySelector(".block-wizard__step-description")!.textContent).toBe(
      "Tell us who you are.",
    );
  });

  it("uses the heading level itself with no title, and stops at h6", async () => {
    const untitled = await render(wizard({ title: undefined }));
    expect(untitled.el.querySelector(".section-header")).toBeNull();
    expect(untitled.el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(stepTitle(untitled.el).tagName).toBe("H2");
    await untitled.rerender(wizard({ headingLevel: 6 }));
    expect(stepTitle(untitled.el).tagName).toBe("H6");
  });

  it("draws the indicator with Steps: one tab per step, the current one selected", async () => {
    const { el } = await render(wizard({ defaultStep: "profile" }));
    const steps = el.querySelector(".block-wizard__steps > .steps")!;
    expect(steps.className).toBe("steps steps--horizontal steps--md steps--numbered");
    // No panels and no buttons of Steps' own.
    expect(steps.querySelector(".steps__content, .steps__actions")).toBeNull();
    const tabs = triggers(el);
    expect(tabs.map((tab) => tab.querySelector(".steps__title")!.textContent)).toEqual([
      "Account",
      "Profile",
      "Review",
    ]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(tabs[0]!.hasAttribute("data-complete")).toBe(true);
    expect(tabs[1]!.hasAttribute("data-current")).toBe(true);
    expect(tabs[2]!.hasAttribute("data-incomplete")).toBe(true);
    expect(tabs.every((tab) => !tab.hasAttribute("aria-controls"))).toBe(true);
  });

  it("marks an optional step with optionalLabel", async () => {
    const { el, rerender } = await render(wizard());
    const descriptions = () =>
      triggers(el).map((tab) => tab.querySelector(".steps__description")?.textContent ?? null);
    expect(descriptions()).toEqual([null, "Optional", null]);
    await rerender(wizard({ optionalLabel: "If you like" }));
    expect(descriptions()).toEqual([null, "If you like", null]);
  });

  it("shows no back button on the first step, and the complete label on the last", async () => {
    const { el } = await render(wizard());
    expect(buttons(el)).toEqual(["Continue"]);
    expect(forward(el).classList.contains("btn--primary")).toBe(true);
    await click(forward(el));
    expect(buttons(el)).toEqual(["Back", "Continue"]);
    expect(backButton(el)!.classList.contains("btn--secondary")).toBe(true);
    await click(forward(el));
    expect(buttons(el)).toEqual(["Back", "Finish"]);
  });

  it("moves forwards and back, and reports each step", async () => {
    const onStepChange = vi.fn();
    const { el } = await render(wizard({ onStepChange }));
    await click(forward(el));
    expect(stepTitle(el).textContent).toBe("Profile");
    expect(el.querySelector("input[name='name']")).not.toBeNull();
    expect(el.querySelector("input[name='email']")).toBeNull();
    await click(backButton(el)!);
    expect(stepTitle(el).textContent).toBe("Account");
    expect(onStepChange.mock.calls).toEqual([["profile"], ["account"]]);
  });

  it("goes forwards when its form is submitted", async () => {
    const { el } = await render(wizard());
    await submit(el);
    expect(stepTitle(el).textContent).toBe("Profile");
  });

  it("moves focus to the step's title and announces it after a change, not before", async () => {
    const { el } = await render(wizard());
    expect(status(el)).toBe("");
    expect(document.activeElement).not.toBe(stepTitle(el));
    await click(forward(el));
    expect(status(el)).toBe("Step 2 of 3: Profile");
    expect(document.activeElement).toBe(stepTitle(el));
    await click(forward(el));
    expect(status(el)).toBe("Step 3 of 3: Review");
    expect(document.activeElement).toBe(stepTitle(el));
  });

  it("writes the announcement from stepLabel", async () => {
    const { el } = await render(wizard({ stepLabel: "{current}/{total}" }));
    await click(forward(el));
    expect(status(el)).toBe("2/3: Profile");
  });

  it("starts on defaultStep, and on the first step for an id it doesn't have", async () => {
    const { el } = await render(wizard({ defaultStep: "review" }));
    expect(stepTitle(el).textContent).toBe("Review");
    await act(async () => unmount!());
    host.remove();
    const other = await render(wizard({ defaultStep: "billing" }));
    expect(stepTitle(other.el).textContent).toBe("Account");
  });

  it("follows a controlled step, and only reports a move it can't make itself", async () => {
    const onStepChange = vi.fn();
    const { el, rerender } = await render(wizard({ step: "account", onStepChange }));
    await click(forward(el));
    expect(onStepChange).toHaveBeenCalledWith("profile");
    expect(stepTitle(el).textContent).toBe("Account");
    expect(status(el)).toBe("");
    await rerender(wizard({ step: "profile", onStepChange }));
    expect(stepTitle(el).textContent).toBe("Profile");
    expect(status(el)).toBe("Step 2 of 3: Profile");
    expect(document.activeElement).toBe(stepTitle(el));
  });

  it("asks validateStep before going forwards, and stays when it says no", async () => {
    const validateStep = vi.fn(() => false);
    const onStepChange = vi.fn();
    const { el } = await render(wizard({ validateStep, onStepChange }));
    await click(forward(el));
    expect(validateStep).toHaveBeenCalledWith("account", "next");
    expect(stepTitle(el).textContent).toBe("Account");
    expect(onStepChange).not.toHaveBeenCalled();
    validateStep.mockReturnValue(true);
    await click(forward(el));
    expect(stepTitle(el).textContent).toBe("Profile");
  });

  it("never asks validateStep on the way back", async () => {
    const validateStep = vi.fn(() => false);
    const { el } = await render(wizard({ defaultStep: "profile", validateStep }));
    await click(backButton(el)!);
    expect(stepTitle(el).textContent).toBe("Account");
    expect(validateStep).not.toHaveBeenCalled();
  });

  it("completes from the last step, once validateStep passes", async () => {
    const validateStep = vi.fn(() => false);
    const onWizardComplete = vi.fn();
    const onStepChange = vi.fn();
    const { el } = await render(
      wizard({ defaultStep: "review", validateStep, onWizardComplete, onStepChange }),
    );
    await click(forward(el));
    expect(validateStep).toHaveBeenCalledWith("review", "complete");
    expect(onWizardComplete).not.toHaveBeenCalled();
    validateStep.mockReturnValue(true);
    await click(forward(el));
    expect(onWizardComplete).toHaveBeenCalledTimes(1);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(stepTitle(el).textContent).toBe("Review");
  });

  it("holds both buttons while a validateStep promise is pending, then moves", async () => {
    let answer!: (ok: boolean) => void;
    const validateStep = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const { el } = await render(wizard({ defaultStep: "profile", validateStep }));
    await click(forward(el));
    expect(forward(el).getAttribute("aria-busy")).toBe("true");
    expect(forward(el).getAttribute("aria-disabled")).toBe("true");
    expect(backButton(el)!.disabled).toBe(true);
    // Nothing moves, and nothing is asked twice, while it waits.
    await click(forward(el));
    await submit(el);
    await click(triggers(el)[0]!);
    expect(validateStep).toHaveBeenCalledTimes(1);
    expect(stepTitle(el).textContent).toBe("Profile");

    await act(async () => answer(true));
    expect(stepTitle(el).textContent).toBe("Review");
    expect(forward(el).hasAttribute("aria-busy")).toBe(false);
    expect(backButton(el)!.disabled).toBe(false);
  });

  it("stays when a validateStep promise answers false, or rejects", async () => {
    const validateStep = vi
      .fn<(step: string) => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("offline"));
    const { el } = await render(wizard({ validateStep }));
    await click(forward(el));
    expect(stepTitle(el).textContent).toBe("Account");
    expect(forward(el).hasAttribute("aria-busy")).toBe(false);
    await click(forward(el));
    expect(stepTitle(el).textContent).toBe("Account");
    expect(forward(el).hasAttribute("aria-busy")).toBe(false);
  });

  it("drops a late answer when the step changed while it waited", async () => {
    let answer!: (ok: boolean) => void;
    const validateStep = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const onStepChange = vi.fn();
    const { el, rerender } = await render(wizard({ step: "profile", validateStep, onStepChange }));
    await click(forward(el));
    await rerender(wizard({ step: "account", validateStep, onStepChange }));
    await act(async () => answer(true));
    expect(onStepChange).not.toHaveBeenCalled();
    expect(forward(el).hasAttribute("aria-busy")).toBe(false);
  });

  it("shows the forward button loading, and holds still, while completing", async () => {
    const onWizardComplete = vi.fn();
    const { el } = await render(
      wizard({ defaultStep: "review", completing: true, onWizardComplete }),
    );
    expect(forward(el).getAttribute("aria-busy")).toBe("true");
    expect(backButton(el)!.disabled).toBe(true);
    await submit(el);
    await click(triggers(el)[0]!);
    expect(onWizardComplete).not.toHaveBeenCalled();
    expect(stepTitle(el).textContent).toBe("Review");
  });

  it("when linear, goes back from the indicator and never forwards", async () => {
    const validateStep = vi.fn(() => true);
    const { el } = await render(wizard({ defaultStep: "profile", validateStep }));
    expect(triggers(el).map((tab) => tab.getAttribute("aria-disabled"))).toEqual([
      null,
      null,
      "true",
    ]);
    await click(triggers(el)[2]!);
    expect(stepTitle(el).textContent).toBe("Profile");
    await click(triggers(el)[0]!);
    expect(stepTitle(el).textContent).toBe("Account");
    expect(validateStep).not.toHaveBeenCalled();
    expect(triggers(el).map((tab) => tab.getAttribute("aria-disabled"))).toEqual([
      null,
      "true",
      "true",
    ]);
  });

  it("when not linear, jumps anywhere, asking validateStep on the way forwards", async () => {
    const validateStep = vi.fn(() => false);
    const { el } = await render(wizard({ linear: false, validateStep }));
    expect(el.querySelector("section")!.classList.contains("block-wizard--linear")).toBe(false);
    expect(triggers(el).some((tab) => tab.hasAttribute("aria-disabled"))).toBe(false);
    await click(triggers(el)[2]!);
    expect(validateStep).toHaveBeenCalledWith("account", "next");
    expect(stepTitle(el).textContent).toBe("Account");
    validateStep.mockReturnValue(true);
    await click(triggers(el)[2]!);
    expect(stepTitle(el).textContent).toBe("Review");
    validateStep.mockClear();
    await click(triggers(el)[1]!);
    expect(stepTitle(el).textContent).toBe("Profile");
    expect(validateStep).not.toHaveBeenCalled();
  });

  it("puts the footer slot before the buttons, and nothing when there is none", async () => {
    const { el, rerender } = await render(wizard());
    const footer = () =>
      [...el.querySelector(".block-wizard__footer")!.children].map((child) => child.className);
    expect(footer()).toEqual(["block-wizard__buttons"]);
    await rerender(wizard({ footer: <a href="#exit">Save and exit</a> }));
    expect(footer()).toEqual(["block-wizard__extra", "block-wizard__buttons"]);
    expect(el.querySelector(".block-wizard__extra a")!.textContent).toBe("Save and exit");
  });

  it("names its layout and alignment, and hands the section props on", async () => {
    const { el } = await render(
      wizard({ layout: "sidebar", align: "center", tone: "inverse", padding: "lg" }),
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--inverse block-section--padding-lg block-wizard block-wizard--sidebar block-wizard--align-center block-wizard--linear",
    );
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.querySelector(".section-header--center")).not.toBeNull();
    // The indicator stays Steps' horizontal list: the stylesheet turns it.
    expect(section.querySelector(".steps--horizontal")).not.toBeNull();
  });

  it("renders the heading alone with no steps", async () => {
    const { el } = await render(wizard({ steps: [] }));
    expect(el.querySelector(".section-header")).not.toBeNull();
    expect(el.querySelector(".block-wizard__body")).toBeNull();
  });

  it("forwards its ref, takes a class and another host, and keeps a caller's name", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      wizard({ ref, className: "mine", render: <div />, "aria-label": "Sign up" }),
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Sign up");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("stamps the page's direction on its indicator, and nothing else changes", () => {
    const ui = wizard({ layout: "sidebar", defaultStep: "profile", footer: "Save and exit" });
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".steps")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["stacked", "sidebar"] as const) {
      const ui = wizard({ layout, defaultStep: "profile", footer: <a href="#exit">Exit</a> });
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      // The step ahead is marked in the server's markup, before any script.
      const unreachable = () => triggers(host).map((tab) => tab.getAttribute("aria-disabled"));
      expect(unreachable()).toEqual([null, null, "true"]);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, layout).not.toHaveBeenCalled();
      errors.mockRestore();
      expect(unreachable()).toEqual([null, null, "true"]);
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
