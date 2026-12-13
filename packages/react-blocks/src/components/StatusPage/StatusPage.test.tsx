// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider, internalGlyph } from "@ui-organized/react";
import { StatusPage, type StatusPageAction } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@ui-organized/react", async (original) => {
  const actual = await original<typeof import("@ui-organized/react")>();
  return {
    ...actual,
    // The icon it is given, by name: a string, or the system glyph it stands for.
    FeaturedIcon: ({ icon, variant, size }: Record<string, unknown>) => (
      <span
        className="featured-icon"
        data-icon={typeof icon === "string" ? icon : (icon as { displayName?: string }).displayName}
        data-variant={variant as string}
        data-size={size as string}
      />
    ),
  };
});

let host: HTMLElement;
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

const actions: StatusPageAction[] = [
  { label: "Back to home", href: "/" },
  { label: "Read the docs", href: "/docs" },
  { label: "Contact us", href: "/contact" },
];

describe("StatusPage", () => {
  it("renders a centred not-found page, its title an h1 that names the section", async () => {
    const el = await render(
      <StatusPage code="404" title="Page not found" description="Nothing lives here." />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-lg block-status-page block-status-page--centered block-status-page--not-found block-status-page--align-center",
    );
    expect(section.hasAttribute("role")).toBe(false);

    const body = section.querySelector(
      ":scope > .block-section__inner > .block-status-page__layout > .block-status-page__body",
    )!;
    expect([...body.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-status-page__icon",
      "block-status-page__code",
      "section-header",
    ]);
    const icon = body.querySelector(".featured-icon") as HTMLElement;
    expect(icon.dataset).toMatchObject({ icon: "Glyph(search)", variant: "neutral", size: "xl" });

    const code = body.querySelector("p.block-status-page__code")!;
    expect(code.textContent).toBe("404");
    expect(code.getAttribute("aria-hidden")).toBe("true");

    const header = body.querySelector(".section-header")!;
    expect(header.className).toContain("section-header--lg section-header--center");
    const title = header.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H1");
    expect(title.textContent).toBe("Page not found");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(header.querySelector(".section-header__description")!.textContent).toBe(
      "Nothing lives here.",
    );
    expect(section.querySelector(".block-status-page__actions")).toBeNull();
    expect(section.querySelector(".block-status-page__content")).toBeNull();
    expect(section.querySelector(".block-status-page__media")).toBeNull();
  });

  it("picks each status's icon, colour and role", async () => {
    const expected = {
      "not-found": ["Glyph(search)", "neutral", null],
      error: ["Glyph(alert-circle)", "error", "alert"],
      success: ["Glyph(check-circle)", "success", "status"],
      maintenance: ["Glyph(settings)", "caution", null],
    } as const;
    for (const [status, [glyph, color, role]] of Object.entries(expected)) {
      const el = await render(<StatusPage status={status as never} title="Title" />);
      const section = el.querySelector("section")!;
      expect(section.className, status).toContain(`block-status-page--${status}`);
      expect(section.getAttribute("role"), status).toBe(role);
      const icon = el.querySelector(".featured-icon") as HTMLElement;
      expect(icon.dataset.icon, status).toBe(glyph);
      expect(icon.dataset.variant, status).toBe(color);
      await act(async () => unmount!());
    }
    expect(internalGlyph("search").displayName).toBe("Glyph(search)");
  });

  it("takes an icon of its own, in the status's colour", async () => {
    const el = await render(<StatusPage status="error" icon="plug" title="Offline" />);
    const icon = el.querySelector(".featured-icon") as HTMLElement;
    expect(icon.dataset).toMatchObject({ icon: "plug", variant: "error" });
  });

  it("keeps a caller's role when the status has none, and its own when it has", async () => {
    let el = await render(<StatusPage role="main" title="Page not found" />);
    expect(el.querySelector("section")!.getAttribute("role")).toBe("main");
    await act(async () => unmount!());
    el = await render(<StatusPage status="error" role="main" title="Something broke" />);
    expect(el.querySelector("section")!.getAttribute("role")).toBe("alert");
  });

  it("draws its actions as buttons, the first primary and the rest secondary", async () => {
    const el = await render(<StatusPage title="Page not found" actions={actions} />);
    const links = [...el.querySelectorAll(".block-status-page__actions > a")];
    expect(links.map((a) => a.textContent)).toEqual([
      "Back to home",
      "Read the docs",
      "Contact us",
    ]);
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/", "/docs", "/contact"]);
    expect(links.map((a) => a.className.match(/btn--(primary|secondary|ghost)/)![1])).toEqual([
      "primary",
      "secondary",
      "secondary",
    ]);
    expect(links.every((a) => a.classList.contains("btn--lg"))).toBe(true);
  });

  it("lets an action choose its intent, and renders nothing for no actions", async () => {
    let el = await render(
      <StatusPage title="Done" actions={[{ label: "Undo", href: "#undo", intent: "ghost" }]} />,
    );
    expect(el.querySelector(".block-status-page__actions > a")!.className).toContain("btn--ghost");
    await act(async () => unmount!());
    el = await render(<StatusPage title="Done" actions={[]} />);
    expect(el.querySelector(".block-status-page__actions")).toBeNull();
  });

  it("renders links through render, renderLink, and runs their onClick", async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const el = await render(
      <StatusPage
        title="Page not found"
        renderLink={(link) =>
          link.href === "/docs" ? (
            <a data-router="" href="/x">
              {link.label}
            </a>
          ) : undefined
        }
        actions={[
          { label: "Try again", render: <button type="button" />, onClick },
          { label: "Docs", href: "/docs" },
          { label: "Home", href: "/" },
        ]}
      />,
    );
    const [retry, docs, home] = [...el.querySelector(".block-status-page__actions")!.children];
    expect(retry!.tagName).toBe("BUTTON");
    await act(async () => (retry as HTMLElement).click());
    expect(onClick).toHaveBeenCalledOnce();
    expect(docs!.hasAttribute("data-router")).toBe(true);
    expect(docs!.getAttribute("href")).toBe("/x");
    expect(home!.getAttribute("href")).toBe("/");
  });

  it("puts its children under the actions", async () => {
    const el = await render(
      <StatusPage title="Something broke" actions={actions}>
        <code>req_123</code>
      </StatusPage>,
    );
    const body = el.querySelector(".block-status-page__body")!;
    expect(body.lastElementChild!.className).toBe("block-status-page__content");
    expect(body.lastElementChild!.innerHTML).toBe("<code>req_123</code>");
    expect(body.lastElementChild!.previousElementSibling!.className).toBe(
      "block-status-page__actions",
    );
  });

  it("splits: the text starts at the edge, beside its media", async () => {
    const el = await render(
      <StatusPage layout="split" title="Back soon" media={<img alt="" src="/tools.svg" />} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain(
      "block-status-page--split block-status-page--not-found block-status-page--align-start",
    );
    expect(section.querySelector(".section-header")!.className).not.toContain(
      "section-header--center",
    );
    const layout = section.querySelector(".block-status-page__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-status-page__body",
      "block-status-page__media",
    ]);
    expect(layout.querySelector(".block-status-page__media > img")).not.toBeNull();
  });

  it("ignores media when centred, and takes an alignment either way", async () => {
    let el = await render(<StatusPage title="Back soon" media={<img alt="" />} align="start" />);
    expect(el.querySelector(".block-status-page__media")).toBeNull();
    expect(el.querySelector("section")!.className).toContain(
      "block-status-page--centered block-status-page--not-found block-status-page--align-start",
    );
    await act(async () => unmount!());
    el = await render(<StatusPage layout="split" align="center" title="Back soon" />);
    expect(el.querySelector("section")!.className).toContain("block-status-page--align-center");
    expect(el.querySelector(".section-header")!.className).toContain("section-header--center");
  });

  it("takes an eyebrow, a heading level and a name of its own", async () => {
    const el = await render(
      <StatusPage eyebrow="Checkout" title="Order placed" headingLevel={2} aria-label="Result" />,
    );
    expect(el.querySelector(".section-header__eyebrow")!.textContent).toBe("Checkout");
    expect(el.querySelector(".section-header__title")!.tagName).toBe("H2");
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Result");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("hands tone, padding and width to its section, forwards its ref and takes a host", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <StatusPage
        ref={ref}
        render={<main />}
        tone="inverse"
        padding="sm"
        width="md"
        className="mine"
        title="Page not found"
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toContain("block-section--inverse block-section--padding-sm");
    expect(root.className).toContain("mine");
    expect(root.querySelector(".block-section__inner")!.className).toContain("block-container--md");
  });

  it("renders the same markup under rtl", () => {
    for (const layout of ["centered", "split"] as const) {
      const ui = (
        <StatusPage layout={layout} code="404" title="Page not found" actions={actions} media="x" />
      );
      expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>)).toBe(
        renderToStaticMarkup(ui),
      );
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["centered", "split"] as const) {
      const ui = (
        <StatusPage
          layout={layout}
          status="error"
          code="500"
          title="Something broke"
          description="Try again in a moment."
          actions={actions}
          media={<img alt="" src="/x.svg" />}
        >
          <code>req_123</code>
        </StatusPage>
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
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
