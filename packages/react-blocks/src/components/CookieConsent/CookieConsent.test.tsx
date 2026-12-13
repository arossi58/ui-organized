// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { CookieConsent, type Consent, type CookieConsentProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The dialog and the switches are zag machines, and jsdom lacks these.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const categories = [
  { id: "necessary", label: "Necessary", description: "The site needs these.", required: true },
  { id: "analytics", label: "Analytics", description: "Counts visits." },
  { id: "marketing", label: "Marketing" },
];

const base: CookieConsentProps = {
  message: "We use cookies to keep the site working.",
  categories,
  acceptLabel: "Accept all",
  rejectLabel: "Reject all",
  customizeLabel: "Customize",
  saveLabel: "Save choices",
  preferencesTitle: "Cookie preferences",
};

let host: HTMLElement;
// Unmounted, not just removed: the dialogs are portalled outside the host.
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const button = (name: string, within: ParentNode = document) =>
  [...within.querySelectorAll("button")].find((b) => b.textContent === name)!;
const switches = () => [
  ...document.querySelectorAll<HTMLInputElement>(".block-cookie-consent__category input"),
];

/** Called once, with exactly these arguments. */
function once(fn: ReturnType<typeof vi.fn>, ...args: unknown[]) {
  expect(fn).toHaveBeenCalledTimes(1);
  expect(fn).toHaveBeenCalledWith(...args);
}

/** What each switch shows, which is its machine's state, not the native input's. */
const shown = () =>
  [...document.querySelectorAll(".block-cookie-consent__category > .switch")].map(
    (el) => el.getAttribute("data-state") === "checked",
  );

async function click(target: Element) {
  await act(async () => {
    (target as HTMLElement).click();
  });
}

/** Long enough for the dialog's own focus return, a frame and a task after it closes, and ours after it. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

describe("CookieConsent, banner", () => {
  it("renders a region named Cookie consent with the message and three buttons", async () => {
    const el = await render(<CookieConsent {...base} title="Cookies" />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-cookie-consent block-cookie-consent--banner");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-label")).toBe("Cookie consent");

    const layout = root.querySelector(
      ":scope > .block-cookie-consent__panel > .block-cookie-consent__layout",
    )!;
    const text = layout.querySelector(":scope > .block-cookie-consent__text")!;
    expect(text.querySelector("p.block-cookie-consent__title")!.textContent).toBe("Cookies");
    expect(text.querySelector("div.block-cookie-consent__message")!.textContent).toBe(base.message);

    const actions = layout.querySelector(":scope > .block-cookie-consent__actions")!;
    expect([...actions.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Customize",
      "Reject all",
      "Accept all",
    ]);
    const more = actions.querySelector(":scope > .block-cookie-consent__more")!;
    expect(more.getAttribute("aria-haspopup")).toBe("dialog");
    expect(more.classList.contains("btn--tertiary")).toBe(true);
    // Nothing else until customize is pressed.
    expect(dialog()).toBeNull();
    expect(el.querySelector(".block-cookie-consent__categories")).toBeNull();
  });

  it("draws reject and accept as the same Button, side by side", async () => {
    const el = await render(<CookieConsent {...base} />);
    const [reject, accept] = [
      ...el.querySelectorAll(".block-cookie-consent__choices > button"),
    ] as HTMLElement[];
    expect(reject!.textContent).toBe("Reject all");
    expect(accept!.textContent).toBe("Accept all");
    expect(reject!.className).toBe(accept!.className);
    expect(reject!.className).toContain("btn--primary btn--md");
  });

  it("takes a name, a host element, a class, a ref and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <CookieConsent
        {...base}
        ref={ref}
        render={<aside className="mine" />}
        className="pinned"
        data-testid="consent"
        regionLabel="Privacy"
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("ASIDE");
    expect(root.className).toBe("block-cookie-consent block-cookie-consent--banner pinned mine");
    expect(root.getAttribute("aria-label")).toBe("Privacy");
    expect(root.dataset.testid).toBe("consent");
    expect(ref.current).toBe(root);
  });

  it("lets aria-label and aria-labelledby win over regionLabel", async () => {
    let el = await render(<CookieConsent {...base} aria-label="Cookies" regionLabel="Privacy" />);
    expect(el.firstElementChild!.getAttribute("aria-label")).toBe("Cookies");
    await act(async () => unmount!());
    el = await render(<CookieConsent {...base} aria-labelledby="heading" />);
    expect(el.firstElementChild!.hasAttribute("aria-label")).toBe(false);
    expect(el.firstElementChild!.getAttribute("aria-labelledby")).toBe("heading");
  });

  it("has no customize button without an optional category, or without its label", async () => {
    let el = await render(<CookieConsent {...base} categories={[categories[0]!]} />);
    expect([...el.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Reject all",
      "Accept all",
    ]);
    await act(async () => unmount!());
    el = await render(<CookieConsent {...base} customizeLabel={undefined} />);
    expect(el.querySelector(".block-cookie-consent__more")).toBeNull();
  });

  it("accept saves every category true, and closes", async () => {
    const onConsentSave = vi.fn();
    const onConsentChange = vi.fn();
    const onOpenChange = vi.fn();
    const el = await render(
      <CookieConsent
        {...base}
        onConsentSave={onConsentSave}
        onConsentChange={onConsentChange}
        onOpenChange={onOpenChange}
      />,
    );
    await click(button("Accept all"));
    const all = { necessary: true, analytics: true, marketing: true };
    once(onConsentSave, all, "accept");
    once(onConsentChange, all);
    once(onOpenChange, false);
    expect(el.innerHTML).toBe("");
  });

  it("reject saves every optional category false, and closes", async () => {
    const onConsentSave = vi.fn();
    const onConsentChange = vi.fn();
    const el = await render(
      <CookieConsent
        {...base}
        defaultConsent={{ analytics: true }}
        onConsentSave={onConsentSave}
        onConsentChange={onConsentChange}
      />,
    );
    await click(button("Reject all"));
    const none = { necessary: true, analytics: false, marketing: false };
    once(onConsentSave, none, "reject");
    once(onConsentChange, none);
    expect(el.innerHTML).toBe("");
  });

  it("reject changes nothing when nothing was allowed, so reports no change", async () => {
    const onConsentChange = vi.fn();
    const onConsentSave = vi.fn();
    await render(
      <CookieConsent {...base} onConsentChange={onConsentChange} onConsentSave={onConsentSave} />,
    );
    await click(button("Reject all"));
    expect(onConsentChange).not.toHaveBeenCalled();
    expect(onConsentSave).toHaveBeenCalledOnce();
  });

  it("customize opens a dialog named by preferencesTitle, with a switch per category", async () => {
    await render(<CookieConsent {...base} />);
    await click(button("Customize"));
    const popup = dialog()!;
    expect(popup.className).toContain(
      "block-cookie-consent__dialog block-cookie-consent__preferences",
    );
    expect(popup.getAttribute("aria-modal")).toBe("true");
    const heading = popup.querySelector("h2")!;
    expect(heading.textContent).toBe("Cookie preferences");
    expect(popup.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(popup.querySelector('.dialog__close[aria-label="Close"]')).not.toBeNull();

    const items = [...popup.querySelectorAll("ul.block-cookie-consent__categories > li")];
    expect(items.map((li) => li.querySelector(".switch__label")!.textContent)).toEqual([
      "Necessary",
      "Analytics",
      "Marketing",
    ]);
    expect(
      items.map(
        (li) => li.querySelector(".block-cookie-consent__category-description")?.textContent,
      ),
    ).toEqual(["The site needs these.", "Counts visits.", undefined]);
    // A required category is on and can't be turned off.
    const inputs = switches();
    expect(inputs.map((i) => i.checked)).toEqual([true, false, false]);
    expect(inputs.map((i) => i.disabled)).toEqual([true, false, false]);
    expect([...popup.querySelectorAll(".dialog__footer button")].map((b) => b.textContent)).toEqual(
      ["Save choices"],
    );
  });

  it("flips a switch, reports it, and saves the switches as set", async () => {
    const onConsentChange = vi.fn();
    const onConsentSave = vi.fn();
    const onOpenChange = vi.fn();
    const el = await render(
      <CookieConsent
        {...base}
        onConsentChange={onConsentChange}
        onConsentSave={onConsentSave}
        onOpenChange={onOpenChange}
      />,
    );
    await click(button("Customize"));
    await click(switches()[1]!);
    const chosen = { necessary: true, analytics: true, marketing: false };
    once(onConsentChange, chosen);
    expect(switches()[1]!.checked).toBe(true);

    await click(button("Save choices"));
    once(onConsentSave, chosen, "save");
    expect(onConsentChange).toHaveBeenCalledOnce();
    once(onOpenChange, false);
    expect(dialog()).toBeNull();
    expect(el.innerHTML).toBe("");
  });

  it("closes the preferences without saving, back to the banner, focus on customize", async () => {
    const onConsentSave = vi.fn();
    const onOpenChange = vi.fn();
    const el = await render(
      <CookieConsent {...base} onConsentSave={onConsentSave} onOpenChange={onOpenChange} />,
    );
    const customize = button("Customize");
    customize.focus();
    await click(customize);
    await settle();
    await click(switches()[2]!);
    await click(dialog()!.querySelector(".dialog__close")!);
    await settle();
    expect(dialog()).toBeNull();
    expect(el.querySelector(".block-cookie-consent--banner")).not.toBeNull();
    expect(document.activeElement).toBe(customize);
    expect(onConsentSave).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();

    // The switches keep what was set, for the next time they are opened.
    await click(customize);
    expect(switches().map((i) => i.checked)).toEqual([true, false, true]);
  });

  it("Escape closes the preferences too", async () => {
    await render(<CookieConsent {...base} />);
    const customize = button("Customize");
    customize.focus();
    await click(customize);
    await settle();
    await act(async () => {
      dialog()!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      );
    });
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(customize);
  });

  it("starts from defaultConsent, and a required category stays on whatever it says", async () => {
    await render(
      <CookieConsent {...base} defaultConsent={{ necessary: false, marketing: true }} />,
    );
    await click(button("Customize"));
    expect(switches().map((i) => i.checked)).toEqual([true, false, true]);
  });

  it("is controlled through consent: a switch asks, and only the prop answers", async () => {
    const onConsentChange = vi.fn();
    function Controlled({ follow }: { follow: boolean }) {
      const [consent, setConsent] = useState<Consent>({ analytics: true });
      return (
        <CookieConsent
          {...base}
          consent={consent}
          onConsentChange={(next) => {
            onConsentChange(next);
            if (follow) setConsent(next);
          }}
        />
      );
    }
    await render(<Controlled follow={false} />);
    await click(button("Customize"));
    expect(shown()).toEqual([true, true, false]);
    await click(switches()[2]!);
    expect(onConsentChange).toHaveBeenLastCalledWith({
      necessary: true,
      analytics: true,
      marketing: true,
    });
    expect(shown()).toEqual([true, true, false]);
  });

  it("is controlled through open: it asks to close, and stays until told", async () => {
    const onOpenChange = vi.fn();
    const el = await render(<CookieConsent {...base} open onOpenChange={onOpenChange} />);
    await click(button("Accept all"));
    once(onOpenChange, false);
    expect(el.querySelector(".block-cookie-consent")).not.toBeNull();
  });

  it("renders nothing while closed, and reopens with the choices last saved", async () => {
    function Reopen() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Cookie settings</button>
          <CookieConsent {...base} open={open} onOpenChange={setOpen} />
        </>
      );
    }
    const el = await render(<Reopen />);
    expect(el.querySelector(".block-cookie-consent")).toBeNull();
    await click(button("Cookie settings"));
    await click(button("Accept all"));
    expect(el.querySelector(".block-cookie-consent")).toBeNull();
    await click(button("Cookie settings"));
    await click(button("Customize"));
    expect(switches().map((i) => i.checked)).toEqual([true, true, true]);
  });

  it("starts closed with defaultOpen false", async () => {
    const el = await render(<CookieConsent {...base} defaultOpen={false} />);
    expect(el.innerHTML).toBe("");
  });

  it("renders the open banner on the server, with no dialog", () => {
    const html = renderToStaticMarkup(<CookieConsent {...base} title="Cookies" />);
    expect(html.startsWith('<div role="region" aria-label="Cookie consent"')).toBe(true);
    expect(html).toContain("Reject all");
    expect(html).not.toContain("dialog__popup");
    expect(renderToStaticMarkup(<CookieConsent {...base} defaultOpen={false} />)).toBe("");
  });

  it("renders the same markup under rtl", () => {
    const ui = <CookieConsent {...base} title="Cookies" />;
    expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>)).toBe(
      renderToStaticMarkup(ui),
    );
  });
});

describe("CookieConsent, dialog", () => {
  const props: CookieConsentProps = { ...base, variant: "dialog", title: "Your privacy" };

  it("renders a modal dialog named by its title, described by its message", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <CookieConsent {...props} ref={ref} className="mine" data-testid="consent" />,
    );
    // Portalled: nothing where the block was rendered.
    expect(el.innerHTML).toBe("");
    const popup = dialog()!;
    expect(popup.className).toContain("dialog__popup--md block-cookie-consent__dialog");
    expect(popup.getAttribute("aria-modal")).toBe("true");
    expect(popup.querySelector(".dialog__close")).toBeNull();

    const root = popup.firstElementChild as HTMLElement;
    expect(root.className).toBe("block-cookie-consent block-cookie-consent--dialog mine");
    expect(root.dataset.testid).toBe("consent");
    expect(root.hasAttribute("role")).toBe(false);
    expect(ref.current).toBe(root);

    const title = root.querySelector("h2.dialog__title.block-cookie-consent__title")!;
    expect(title.textContent).toBe("Your privacy");
    expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
    const message = root.querySelector(".dialog__description.block-cookie-consent__message")!;
    expect(message.textContent).toBe(base.message);
    expect(popup.getAttribute("aria-describedby")).toBe(message.id);

    expect(switches().map((i) => i.checked)).toEqual([true, false, false]);
    const footer = root.querySelector(".dialog__footer.block-cookie-consent__actions")!;
    expect([...footer.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Save choices",
      "Reject all",
      "Accept all",
    ]);
    const [reject, accept] = [
      ...footer.querySelectorAll(".block-cookie-consent__choices > button"),
    ];
    expect(reject!.className).toBe(accept!.className);
  });

  it("is named by regionLabel when it has no title", async () => {
    await render(<CookieConsent {...props} title={undefined} />);
    const popup = dialog()!;
    expect(popup.getAttribute("aria-label")).toBe("Cookie consent");
    expect(popup.querySelector("h2")).toBeNull();
  });

  it("can't be dismissed by Escape: a visitor has to choose", async () => {
    const onOpenChange = vi.fn();
    const onConsentSave = vi.fn();
    await render(
      <CookieConsent {...props} onOpenChange={onOpenChange} onConsentSave={onConsentSave} />,
    );
    await settle();
    await act(async () => {
      dialog()!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      );
    });
    await settle();
    expect(dialog()).not.toBeNull();
    expect(dialog()!.getAttribute("data-state")).toBe("open");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onConsentSave).not.toHaveBeenCalled();
  });

  it("saves the switches as set, and closes", async () => {
    const onConsentSave = vi.fn();
    const onOpenChange = vi.fn();
    await render(
      <CookieConsent {...props} onConsentSave={onConsentSave} onOpenChange={onOpenChange} />,
    );
    await click(switches()[2]!);
    await click(button("Save choices"));
    once(onConsentSave, { necessary: true, analytics: false, marketing: true }, "save");
    once(onOpenChange, false);
    expect(dialog()).toBeNull();
  });

  it("accepts and rejects as the banner does", async () => {
    const onConsentSave = vi.fn();
    await render(<CookieConsent {...props} onConsentSave={onConsentSave} />);
    await click(button("Reject all"));
    once(onConsentSave, { necessary: true, analytics: false, marketing: false }, "reject");
    expect(dialog()).toBeNull();
  });

  it("has no save button without an optional category", async () => {
    await render(<CookieConsent {...props} categories={[categories[0]!]} />);
    expect([...dialog()!.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Reject all",
      "Accept all",
    ]);
    expect(switches().map((i) => i.disabled)).toEqual([true]);
  });

  it("renders nothing on the server: it opens once the page has loaded", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToStaticMarkup(<CookieConsent {...props} />)).toBe("");
    expect(errors).not.toHaveBeenCalled();
  });
});

describe("CookieConsent, hydration", () => {
  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["banner", "dialog"] as const) {
      const ui = <CookieConsent {...base} variant={variant} title="Cookies" />;
      host = document.createElement("div");
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, variant).not.toHaveBeenCalled();
      errors.mockRestore();
      // Hydrated, the banner is still there and the dialog has arrived.
      expect(host.querySelector(".block-cookie-consent--banner") != null, variant).toBe(
        variant === "banner",
      );
      expect(dialog() != null, variant).toBe(variant === "dialog");
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
