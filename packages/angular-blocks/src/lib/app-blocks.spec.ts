/**
 * The app blocks (AuthForm, SettingsSection, BillingOverview, ProfileHeader,
 * ResourcePage, DashboardPanel and ServiceStatus) in jsdom, from the built
 * package, for the reason blocks.spec.ts gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (a form's values and errors, a range, a view, a search, a panel, a
 * tick's place in its row), its outputs, what only happens once the block is
 * on the page, and how a caller names a section.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioButton, registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import {
  blockAuthFormStyles,
  blockBillingOverviewStyles,
  blockDashboardPanelStyles,
  blockProfileHeaderStyles,
  blockResourcePageStyles,
  blockServiceStatusStyles,
  blockServiceTickStyles,
  blockSettingsSectionStyles,
} from "@ui-organized/blocks-core";
import {
  UioAuthForm,
  UioAuthFormErrorMessage,
  UioAuthFormLogo,
  UioAuthFormMedia,
  UioAuthFormProviders,
  UioAuthFormSuccessMessage,
  UioAuthFormTerms,
  UioBillingOverview,
  UioBillingOverviewActions,
  UioBillingOverviewInvoices,
  UioBillingOverviewNotice,
  UioBillingOverviewPaymentActions,
  UioBillingOverviewPlanActions,
  UioBlockLink,
  UioBlockLinkButton,
  UioDashboardPanel,
  UioDashboardPanelActions,
  UioDashboardPanelContent,
  UioDashboardPanelEmpty,
  UioDashboardPanelError,
  UioDashboardPanelFooter,
  UioDashboardPanelLoading,
  UioProfileHeader,
  UioProfileHeaderActions,
  UioProfileHeaderCover,
  UioProfileHeaderTabs,
  UioResourcePage,
  UioResourcePageActions,
  UioResourcePageBulkActions,
  UioResourcePageEditContent,
  UioResourcePageEmpty,
  UioResourcePageError,
  UioResourcePageFooter,
  UioResourcePageLoading,
  UioResourcePageTable,
  UioResourcePageToolbar,
  UioServiceStatus,
  UioServiceStatusActions,
  UioServiceStatusFooter,
  UioServiceStatusNoIncidents,
  UioSettingsSection,
  UioSettingsSectionActions,
  UioSettingsSectionContent,
  UioSettingsSectionFooter,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

// A stand-in icon library: every glyph the library's controls draw resolves to
// the same mark. An Icon with nothing registered renders nothing.
const GLYPH = `<svg data-glyph=""></svg>`;
const anyGlyph = new Proxy({}, { get: () => GLYPH, has: () => true }) as Record<string, string>;
registerIconSet({
  library: "lucide",
  outline: anyGlyph,
  solid: anyGlyph,
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { check: GLYPH, info: GLYPH, "circle-check": GLYPH });

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  // A Sheet, a dialog, a Tooltip and a Select's list are portalled to the body.
  document.body.innerHTML = "";
  delete server.ngServerMode;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const IMPORTS = [
  UioButton,
  UioBlockLink,
  UioBlockLinkButton,
  UioAuthForm,
  UioAuthFormErrorMessage,
  UioAuthFormLogo,
  UioAuthFormMedia,
  UioAuthFormProviders,
  UioAuthFormSuccessMessage,
  UioAuthFormTerms,
  UioBillingOverview,
  UioBillingOverviewActions,
  UioBillingOverviewInvoices,
  UioBillingOverviewNotice,
  UioBillingOverviewPaymentActions,
  UioBillingOverviewPlanActions,
  UioDashboardPanel,
  UioDashboardPanelActions,
  UioDashboardPanelContent,
  UioDashboardPanelEmpty,
  UioDashboardPanelError,
  UioDashboardPanelFooter,
  UioDashboardPanelLoading,
  UioProfileHeader,
  UioProfileHeaderActions,
  UioProfileHeaderCover,
  UioProfileHeaderTabs,
  UioResourcePage,
  UioResourcePageActions,
  UioResourcePageBulkActions,
  UioResourcePageEditContent,
  UioResourcePageEmpty,
  UioResourcePageError,
  UioResourcePageFooter,
  UioResourcePageLoading,
  UioResourcePageTable,
  UioResourcePageToolbar,
  UioServiceStatus,
  UioServiceStatusActions,
  UioServiceStatusFooter,
  UioServiceStatusNoIncidents,
  UioSettingsSection,
  UioSettingsSectionActions,
  UioSettingsSectionContent,
  UioSettingsSectionFooter,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. Queries run on the whole document, where a Sheet's content goes.
 * With `before: "mount"` Angular renders as a server does: nothing that waits
 * for the page to load has run.
 */
async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    root: fixture.nativeElement as HTMLElement,
    log: fixture.componentInstance.log,
    v: fixture.componentInstance.v,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    /** What a person typing does: the value, then the event the control listens for. */
    async type(target: HTMLElement, value: string) {
      (target as HTMLInputElement).value = value;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    },
    async submit(form: HTMLElement) {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await settle();
    },
    async key(target: HTMLElement, key: string) {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      await settle();
    },
  };
}

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
/** `el` carries these classes, among others. */
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
/** The element a section is named by. */
const labelOf = (host: Element) => {
  const id = host.getAttribute("aria-labelledby");
  return id ? document.getElementById(id) : null;
};
const SECTION_NONE = "block-section block-section--default block-section--padding-none";

// ── ProfileHeader ───────────────────────────────────────────────────────────

const VINNY = { name: "Vinny Rossi" };
const FULL = {
  name: "Vinny Rossi",
  handle: "@vinny",
  description: "Design lead",
  bio: "Keeps the tokens honest.",
  badge: "Admin",
  details: [
    { label: "Lisbon", icon: "info" },
    { label: "Joined March 2021" },
    { label: "vinny.example", href: "/site" },
  ],
};
const STATS = [
  { label: "Projects", value: "24" },
  { label: "Followers", value: "1,284", href: "/followers" },
];

describe("UioProfileHeader", () => {
  it("renders React's defaults: a header, an xl avatar hidden from a reader, and an h1", async () => {
    const { el, all } = await render(`<header uioProfileHeader [profile]="v.p()"></header>`, {
      p: VINNY,
    });
    const host = el("header");
    expect([...host.classList].sort()).toEqual(
      classSet(
        blockProfileHeaderStyles({
          layout: "plain",
          align: "start",
          tone: "default",
          avatarSize: "xl",
        }),
      ),
    );
    expect(host.hasAttribute("data-tone")).toBe(false);
    // A header is no landmark that needs a name: nothing names it.
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    const avatar = el(".block-profile-header__avatar");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(text(avatar)).toBe("VR");
    const name = el(".block-profile-header__name");
    expect(name.tagName).toBe("H1");
    expect(text(name)).toBe("Vinny Rossi");
    expect(
      el(
        ".block-profile-header__cover, .block-profile-header__actions, .block-profile-header__bio, " +
          ".block-profile-header__details, .block-profile-header__stats, .block-profile-header__tabs, .tag",
      ),
    ).toBeNull();
    expect(all(".block-profile-header__handle, .block-profile-header__description")).toEqual([]);
  });

  it("takes every axis, and draws the profile's text, badge and details", async () => {
    const { el, all, set } = await render(
      `<header uioProfileHeader [profile]="v.p()" [layout]="v.layout()" [align]="v.align()"
         [tone]="v.tone()" [avatarSize]="v.size()" [headingLevel]="v.level()"></header>`,
      { p: FULL, layout: "cover", align: "center", tone: "inverse", size: "lg", level: 2 },
    );
    const host = el("header");
    expectHasClasses(
      host,
      blockProfileHeaderStyles({
        layout: "cover",
        align: "center",
        tone: "inverse",
        avatarSize: "lg",
      }),
    );
    expect(host.getAttribute("data-tone")).toBe("inverse");
    expect(el(".block-profile-header__name").tagName).toBe("H2");
    expect(text(el(".block-profile-header__handle"))).toBe("@vinny");
    expect(text(el(".block-profile-header__description"))).toBe("Design lead");
    expect(text(el(".block-profile-header__bio"))).toBe("Keeps the tokens honest.");
    // A badge without a tone is neutral.
    expectHasClasses(el(".block-profile-header__title .tag"), "tag--neutral");
    const details = all(".block-profile-header__detail");
    expect(details.map(text)).toEqual(["Lisbon", "Joined March 2021", "vinny.example"]);
    expect(details[0]!.querySelector(".block-profile-header__detail-icon svg")).not.toBeNull();
    expect(details[1]!.querySelector(".block-profile-header__detail-icon")).toBeNull();
    const link = details[2]!.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("/site");
    expectHasClasses(link, "btn btn--link-neutral block-profile-header__link");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    await set("p", { ...VINNY, badge: "Verified", badgeTone: "success", details: [] });
    expectHasClasses(el(".tag"), "tag--success");
    expect(el(".block-profile-header__details")).toBeNull();
    await set("level", 6);
    expect(el(".block-profile-header__name").tagName).toBe("H6");
    await set("tone", "default");
    expect(host.hasAttribute("data-tone")).toBe(false);
  });

  it("draws the stats as a named group, a linked figure named for both", async () => {
    const { el, all, set } = await render(
      `<header uioProfileHeader [profile]="v.p()" [stats]="v.stats()" [statsLabel]="v.label()"></header>`,
      { p: VINNY, stats: STATS, label: "Stats" },
    );
    const group = el(".block-profile-header__stats");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Stats");
    expect(all("dt.block-profile-header__stat-label").map(text)).toEqual(["Projects", "Followers"]);
    expect(text(all("dd.block-profile-header__stat-value")[0])).toBe("24");
    const link = el("dd a");
    expect(link.getAttribute("href")).toBe("/followers");
    expect(link.getAttribute("aria-label")).toBe("1,284 Followers");
    expect(text(link)).toBe("1,284");
    await set("label", "Activity");
    expect(group.getAttribute("aria-label")).toBe("Activity");
    await set("stats", []);
    expect(el(".block-profile-header__stats")).toBeNull();
  });

  it("draws each slot only when it's given, and the cover only in the cover layout", async () => {
    const { el, set } = await render(
      `<header uioProfileHeader [profile]="v.p()" [layout]="v.layout()">
         @if (v.slots()) { <div uioProfileHeaderCover id="cover">Cover</div> }
         @if (v.slots()) { <button uioProfileHeaderActions id="follow">Follow</button> }
         @if (v.slots()) { <nav uioProfileHeaderTabs id="tabs">Tabs</nav> }
       </header>`,
      { p: VINNY, layout: "plain", slots: true },
    );
    expect(el(".block-profile-header__cover")).toBeNull();
    expect(
      el(".block-profile-header__main > .block-profile-header__actions > #follow"),
    ).not.toBeNull();
    expect(el("header > .block-profile-header__tabs > #tabs")).not.toBeNull();
    await set("layout", "cover");
    expect(el("header > .block-profile-header__cover:first-child > #cover")).not.toBeNull();
    await set("slots", false);
    expect(
      el(
        ".block-profile-header__cover, .block-profile-header__actions, .block-profile-header__tabs",
      ),
    ).toBeNull();
  });

  it("takes its links through ng-template[uioBlockLink], and keeps a caller's name", async () => {
    const { el, all } = await render(
      `<div uioProfileHeader aria-label="Profile" [profile]="v.p()" [stats]="v.stats()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </div>`,
      { p: FULL, stats: STATS },
    );
    const host = el("[uioprofileheader]");
    expect(host.tagName).toBe("DIV");
    expect(host.getAttribute("aria-label")).toBe("Profile");
    const links = all("a.router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app/site", "/app/followers"]);
    expectHasClasses(links[0]!, "block-profile-header__link");
    expect(links[1]!.getAttribute("aria-label")).toBe("1,284 Followers");
  });

  it("renders the same before the page loads", async () => {
    const { el } = await render(
      `<header uioProfileHeader [profile]="v.p()" [stats]="v.stats()"></header>`,
      { p: FULL, stats: STATS },
      { before: "mount" },
    );
    expect(text(el(".block-profile-header__name"))).toBe("Vinny Rossi");
    expect(el("dd a").getAttribute("href")).toBe("/followers");
  });
});

// ── BillingOverview ─────────────────────────────────────────────────────────

const PLAN = { name: "Team", price: "$24", period: "per month" };
const USAGE = [
  { id: "seats", label: "Seats", value: 8, max: 10, valueLabel: "8 of 10" },
  { label: "Storage", value: 120, max: 100, valueLabel: "120 GB of 100 GB" },
  { label: "Calls", value: 3, valueLabel: "3 calls", description: "No limit." },
];
const UPCOMING = {
  title: "Next invoice",
  rows: [{ label: "Team plan", value: "$24" }],
  total: { label: "Total", value: "$24" },
  note: "Due 1 May.",
};

describe("UioBillingOverview", () => {
  it("renders React's defaults: no heading, one column, padding none, width full", async () => {
    const { el, all } = await render(
      `<section uioBillingOverview aria-label="Billing" [plan]="v.plan()"></section>`,
      { plan: PLAN },
    );
    const host = el("section");
    expectHasClasses(host, `${SECTION_NONE} ${blockBillingOverviewStyles({ columns: 1 })}`);
    expect(el(".block-section__inner").classList).toContain("block-container--full");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header")).toBeNull();
    // Without a title the plan's name takes the title's level.
    expect(el(".block-billing-overview__plan-name").tagName).toBe("H2");
    expect(text(el(".block-billing-overview__amount"))).toBe("$24");
    expect(text(el(".block-billing-overview__period"))).toBe("per month");
    expect(all(".block-billing-overview__card")).toHaveLength(1);
    expect(el(".block-billing-overview__usage, .block-billing-overview__payment")).toBeNull();
    // Display only: no field anywhere.
    expect(el("input, select, textarea")).toBeNull();
  });

  it("draws the heading, the cards and the meters, each heading a level under", async () => {
    const { el, all, set } = await render(
      `<section uioBillingOverview title="Billing" [headingLevel]="v.level()"
         [plan]="v.plan()" [usage]="v.usage()" usageTitle="Usage"
         [paymentMethod]="v.method()" paymentTitle="Payment" [upcoming]="v.upcoming()"
         [columns]="v.columns()"></section>`,
      {
        level: 2,
        plan: { ...PLAN, badge: "Current", features: ["10 seats", "Priority support"] },
        usage: USAGE,
        method: {
          label: "Visa ending 4242",
          detail: "Expires 04/28",
          icon: "check",
          badge: "Default",
        },
        upcoming: UPCOMING,
        columns: undefined,
      },
    );
    const host = el("section");
    expectHasClasses(host, blockBillingOverviewStyles({ columns: 2 }));
    expect(text(labelOf(host))).toBe("Billing");
    expect(el(".block-billing-overview__plan-name").tagName).toBe("H3");
    expect(
      all(".block-billing-overview__card-title").map((h) => `${h.tagName} ${text(h)}`),
    ).toEqual(["H3 Usage", "H3 Payment", "H3 Next invoice"]);
    expectHasClasses(el(".block-billing-overview__plan-title .tag"), "tag--neutral");
    expect(all(".block-billing-overview__feature").map(text)).toEqual([
      "10 seats",
      "Priority support",
    ]);
    // A meter with an allowance is a Meter named by its label; one without is text alone.
    const meters = all(".block-billing-overview__meter");
    expect(meters).toHaveLength(3);
    const seats = meters[0]!.querySelector(".meter")!;
    expect(
      seats.querySelector("[role='meter']")?.getAttribute("aria-label") ??
        seats.getAttribute("aria-label"),
    ).toBe("Seats");
    expect(text(meters[0]!.querySelector(".block-billing-overview__meter-value"))).toBe("8 of 10");
    expect(meters[1]!.querySelector(".meter")!.className).toContain("warning");
    expect(meters[2]!.querySelector(".meter")).toBeNull();
    expect(text(meters[2]!.querySelector(".block-billing-overview__meter-description"))).toBe(
      "No limit.",
    );
    expect(text(el(".block-billing-overview__method-label"))).toContain("Visa ending 4242");
    expect(text(el(".block-billing-overview__method-label .tag"))).toBe("Default");
    expect(text(el(".block-billing-overview__method-detail"))).toBe("Expires 04/28");
    expect(el(".block-billing-overview__method-icon svg")).not.toBeNull();
    expect(
      text(el(".block-billing-overview__upcoming .block-order-summary__row--total")),
    ).toContain("$24");
    expect(text(el(".block-billing-overview__note"))).toBe("Due 1 May.");
    await set("columns", 1);
    expectHasClasses(host, blockBillingOverviewStyles({ columns: 1 }));
    await set("level", 5);
    expect(el(".block-billing-overview__plan-name").tagName).toBe("H6");
    await set("usage", []);
    expect(el(".block-billing-overview__usage")).toBeNull();
  });

  it("draws each slot only when it's given; the payment actions alone make the card", async () => {
    const { el, set } = await render(
      `<section uioBillingOverview title="Billing" [plan]="v.plan()" invoicesTitle="Invoices">
         @if (v.slots()) { <button uioBillingOverviewActions id="export">Export</button> }
         @if (v.slots()) { <div uioBillingOverviewNotice id="notice">Payment failed.</div> }
         @if (v.slots()) { <button uioBillingOverviewPlanActions id="change">Change plan</button> }
         @if (v.slots()) { <button uioBillingOverviewPaymentActions id="card">Update card</button> }
         @if (v.slots()) { <table uioBillingOverviewInvoices id="invoices"></table> }
       </section>`,
      { plan: PLAN, slots: true },
    );
    expect(el(".section-header__actions > #export")).not.toBeNull();
    expect(el(".block-billing-overview__notice > #notice")).not.toBeNull();
    expect(
      el(".block-billing-overview__plan > .block-billing-overview__actions > #change"),
    ).not.toBeNull();
    expect(
      el(".block-billing-overview__payment > .block-billing-overview__actions > #card"),
    ).not.toBeNull();
    expectHasClasses(el("section"), blockBillingOverviewStyles({ columns: 2 }));
    expect(
      text(el(".block-billing-overview__invoices > .block-billing-overview__card-title")),
    ).toBe("Invoices");
    expect(el(".block-billing-overview__invoices > #invoices")).not.toBeNull();
    await set("slots", false);
    expect(
      el(
        ".section-header__actions, .block-billing-overview__notice, .block-billing-overview__actions, " +
          ".block-billing-overview__payment, .block-billing-overview__invoices",
      ),
    ).toBeNull();
    expectHasClasses(el("section"), blockBillingOverviewStyles({ columns: 1 }));
  });

  it("keeps a caller's name, padding and width, and renders the same before the page loads", async () => {
    const { el } = await render(
      `<div uioBillingOverview title="Billing" aria-labelledby="mine" padding="lg" width="md"
         [plan]="v.plan()" [upcoming]="v.upcoming()"></div>`,
      { plan: PLAN, upcoming: UPCOMING },
      { before: "mount" },
    );
    const host = el("[uiobillingoverview]");
    expect(host.getAttribute("aria-labelledby")).toBe("mine");
    expectHasClasses(host, "block-section--padding-lg");
    expect(el(".block-section__inner").classList).toContain("block-container--md");
    expect(el(".block-billing-overview__upcoming")).not.toBeNull();
  });
});

// ── DashboardPanel ──────────────────────────────────────────────────────────

const RANGE = {
  label: "Period",
  options: [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "12m", label: "12 months" },
  ],
};
const PANEL_STATS = [
  { label: "Revenue", value: "$48,200", change: "+12%", trend: "up" },
  { label: "Refunds", value: "$1,140", change: "+3%", trend: "up", sentiment: "negative" },
  { label: "Orders", value: "1,284" },
];
const segments = (all: (s: string) => HTMLElement[]) =>
  all(".block-dashboard-panel__range .segmented__item").map((item) =>
    item.getAttribute("data-state"),
  );
const radios = (all: (s: string) => HTMLElement[]) =>
  all(".block-dashboard-panel__range input[type='radio']");

describe("UioDashboardPanel", () => {
  it("renders React's defaults: a section named by its h3, a Card, an empty body", async () => {
    const { el } = await render(`<section uioDashboardPanel title="Revenue"></section>`);
    const host = el("section");
    expect([...host.classList].sort()).toEqual(
      classSet(blockDashboardPanelStyles({ state: "ready", padding: "md" })),
    );
    const title = labelOf(host)!;
    expect(title.tagName).toBe("H3");
    expect(title.classList).toContain("block-dashboard-panel__title");
    expect(text(title)).toBe("Revenue");
    expect(host.hasAttribute("title")).toBe(false);
    expect(el(".block-dashboard-panel__card").classList).toContain("card--padding-none");
    expect(el(".block-dashboard-panel__body").children).toHaveLength(0);
    expect(el(".block-dashboard-panel__body").hasAttribute("aria-busy")).toBe(false);
    expect(
      el(
        ".block-dashboard-panel__controls, .block-dashboard-panel__stats, .block-dashboard-panel__footer, .block-dashboard-panel__description",
      ),
    ).toBeNull();
  });

  it("draws the stats with a hidden word for each move, and takes the labels", async () => {
    const { el, all, set } = await render(
      `<section uioDashboardPanel title="Revenue" description="Last 30 days" [headingLevel]="v.level()"
         [stats]="v.stats()" [changeLabels]="v.labels()" [padding]="v.padding()"></section>`,
      { stats: PANEL_STATS, labels: undefined, level: 3, padding: "md" },
    );
    expect(text(el(".block-dashboard-panel__description"))).toBe("Last 30 days");
    const stats = all(".block-dashboard-panel__stat");
    expect(stats).toHaveLength(3);
    expect(text(stats[0])).toContain("$48,200");
    expect(text(stats[0])).toContain("Up");
    expect(text(stats[2])).not.toContain("Up");
    await set("labels", { up: "Rose" });
    expect(text(all(".block-dashboard-panel__stat")[0])).toContain("Rose");
    await set("level", 2);
    expect(labelOf(el("section"))!.tagName).toBe("H2");
    await set("padding", "none");
    expectHasClasses(el("section"), blockDashboardPanelStyles({ state: "ready", padding: "none" }));
    await set("stats", []);
    expect(el(".block-dashboard-panel__stats")).toBeNull();
  });

  it("shows only the state's body: the content, a busy Skeleton, or the page's own", async () => {
    const { el, set } = await render(
      `<section uioDashboardPanel title="Revenue" [state]="v.state()" [skeletonHeight]="200">
         <div uioDashboardPanelContent id="chart">Chart</div>
         <div uioDashboardPanelEmpty id="empty">No sales</div>
         <div uioDashboardPanelError id="error">Couldn't load</div>
         @if (v.loading()) { <div uioDashboardPanelLoading id="loading">Loading</div> }
       </section>`,
      { state: "ready", loading: false },
    );
    const body = () => el(".block-dashboard-panel__body");
    expect(body().querySelector("#chart")).not.toBeNull();
    await set("state", "loading");
    expectHasClasses(el("section"), blockDashboardPanelStyles({ state: "loading", padding: "md" }));
    expect(body().getAttribute("aria-busy")).toBe("true");
    expect(body().querySelector("#chart")).toBeNull();
    expect(body().querySelector(".skeleton")).not.toBeNull();
    await set("loading", true);
    expect(body().querySelector("#loading")).not.toBeNull();
    expect(body().querySelector(".skeleton")).toBeNull();
    await set("state", "empty");
    expect(body().hasAttribute("aria-busy")).toBe(false);
    expect(body().querySelector("#empty")).not.toBeNull();
    await set("state", "error");
    expect(body().querySelector("#error")).not.toBeNull();
    expect(body().querySelector("#empty, #chart")).toBeNull();
  });

  it("keeps its own range, starting from the default, and reports a new one once", async () => {
    const { all, log, click } = await render(
      `<section uioDashboardPanel title="Revenue" [range]="v.range()" defaultRangeValue="30d"
         (rangeChange)="log.push($event)"><button uioDashboardPanelActions id="export">Export</button></section>`,
      { range: RANGE },
    );
    expect(
      document.querySelector(
        ".block-dashboard-panel__controls > .block-dashboard-panel__actions > #export",
      ),
    ).not.toBeNull();
    expect(
      document
        .querySelector(".block-dashboard-panel__range [role='radiogroup']")!
        .getAttribute("aria-label"),
    ).toBe("Period");
    expect(segments(all)).toEqual(["unchecked", "checked", "unchecked"]);
    await click(radios(all)[2]!);
    expect(log).toEqual(["12m"]);
    expect(segments(all)).toEqual(["unchecked", "unchecked", "checked"]);
    await click(radios(all)[2]!);
    expect(log).toEqual(["12m"]);
  });

  it("holds a bound range until the caller moves it", async () => {
    const { all, log, click, set } = await render(
      `<section uioDashboardPanel title="Revenue" [range]="v.range()" [rangeValue]="v.value()"
         (rangeChange)="log.push($event)"></section>`,
      { range: RANGE, value: "12m" },
    );
    expect(segments(all)).toEqual(["unchecked", "unchecked", "checked"]);
    await click(radios(all)[0]!);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(log).toEqual(["7d"]);
    expect(segments(all)).toEqual(["unchecked", "unchecked", "checked"]);
    await set("value", "7d");
    expect(segments(all)).toEqual(["checked", "unchecked", "unchecked"]);
    // A value the options don't list counts as the first.
    await set("value", "5y");
    expect(segments(all)).toEqual(["checked", "unchecked", "unchecked"]);
  });

  it("draws the range as a Select, and no control for a range with no options", async () => {
    const { el, set } = await render(
      `<section uioDashboardPanel title="Revenue" [range]="v.range()" rangeControl="select"></section>`,
      { range: RANGE },
    );
    expect(el(".block-dashboard-panel__range .select-field__trigger")).not.toBeNull();
    expect(text(el(".block-dashboard-panel__range .select-field__trigger"))).toContain("7 days");
    await set("range", { label: "Period", options: [] });
    expect(el(".block-dashboard-panel__controls")).toBeNull();
  });

  it("keeps a caller's name, takes another host, and renders the same before the page loads", async () => {
    const { el } = await render(
      `<div uioDashboardPanel title="Revenue" aria-label="Sales" [range]="v.range()">
         <span uioDashboardPanelFooter id="foot">View all</span>
       </div>`,
      { range: RANGE },
      { before: "mount" },
    );
    const host = el("[uiodashboardpanel]");
    expect(host.tagName).toBe("DIV");
    expect(host.getAttribute("aria-label")).toBe("Sales");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".block-dashboard-panel__footer > #foot")).not.toBeNull();
    expect(el(".block-dashboard-panel__range .segmented__item")?.getAttribute("data-state")).toBe(
      "checked",
    );
  });
});

// ── SettingsSection ─────────────────────────────────────────────────────────

const statusLines = (all: (s: string) => HTMLElement[]) =>
  all(".block-settings-section__status").map((p) => [p.getAttribute("role"), text(p)]);

describe("UioSettingsSection", () => {
  it("renders React's defaults: a section named by its h2, no card, no footer", async () => {
    const { el } = await render(
      `<section uioSettingsSection title="Profile">
         <div uioSettingsSectionContent id="controls">Fields</div>
       </section>`,
    );
    const host = el("section");
    expect([...host.classList].sort()).toEqual(
      classSet(blockSettingsSectionStyles({ variant: "default", layout: "side" })),
    );
    const title = labelOf(host)!;
    expect(title.tagName).toBe("H2");
    expect(title.className).toBe("block-settings-section__title text-strong-heading-small");
    expect(host.hasAttribute("title")).toBe(false);
    const layout = el("section > .block-settings-section__layout");
    expect(layout.classList).not.toContain("card");
    expect(
      el("div.block-settings-section__main > .block-settings-section__controls > #controls"),
    ).not.toBeNull();
    expect(
      el(".block-settings-section__footer, .block-settings-section__actions, form"),
    ).toBeNull();
  });

  it("takes every axis and draws a card for card and danger", async () => {
    const { el, set } = await render(
      `<section uioSettingsSection title="Profile" description="How you appear."
         [variant]="v.variant()" [layout]="v.layout()" [headingLevel]="v.level()"></section>`,
      { variant: "card", layout: "stacked", level: 3 },
    );
    const host = el("section");
    expectHasClasses(host, blockSettingsSectionStyles({ variant: "card", layout: "stacked" }));
    expectHasClasses(el(".block-settings-section__layout"), "card card--padding-none");
    expect(labelOf(host)!.tagName).toBe("H3");
    expect(text(el(".block-settings-section__description"))).toBe("How you appear.");
    // No children: no controls box.
    expect(el(".block-settings-section__controls")).toBeNull();
    await set("variant", "default");
    expect(el(".block-settings-section__layout").classList).not.toContain("card");
  });

  it("draws the save footer with both status lines from the start, speaking by status", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioSettingsSection title="Profile" saveLabel="Save" resetLabel="Discard"
         [status]="v.status()" [statusMessages]="v.messages()"
         (settingsSave)="log.push('save')" (settingsReset)="log.push('reset')"></section>`,
      {
        status: "idle",
        messages: { dirty: "Unsaved changes", saved: "Saved", error: "Couldn't save" },
      },
    );
    expect(statusLines(all)).toEqual([
      ["status", ""],
      ["alert", ""],
    ]);
    const [reset, save] = all(".block-settings-section__buttons button");
    expect(text(reset)).toBe("Discard");
    expect(reset!.getAttribute("type")).toBe("button");
    expectHasClasses(reset!, "btn--secondary");
    expect(save!.getAttribute("type")).toBe("button");
    expect((save as HTMLButtonElement).disabled).toBe(true);
    expect((reset as HTMLButtonElement).disabled).toBe(true);
    // Idle: a press saves nothing.
    await click(save!);
    expect(log).toEqual([]);
    await set("status", "dirty");
    expect(statusLines(all)).toEqual([
      ["status", "Unsaved changes"],
      ["alert", ""],
    ]);
    await click(save!);
    await click(reset!);
    expect(log).toEqual(["save", "reset"]);
    await set("status", "saving");
    expect(save!.getAttribute("aria-busy")).toBe("true");
    await click(save!);
    expect(log).toEqual(["save", "reset"]);
    expect(statusLines(all)).toEqual([
      ["status", ""],
      ["alert", ""],
    ]);
    await set("status", "error");
    expect(statusLines(all)).toEqual([
      ["status", ""],
      ["alert", "Couldn't save"],
    ]);
    await set("status", "saved");
    expect(statusLines(all)[0]).toEqual(["status", "Saved"]);
    // The same two lines throughout: never re-created.
    expect(all(".block-settings-section__status")).toHaveLength(2);
  });

  it("saves from a form's submit, the button a submit button", async () => {
    const { el, log, submit, set } = await render(
      `<section uioSettingsSection title="Profile" saveLabel="Save" form [status]="v.status()"
         (settingsSave)="log.push('save')">
         <input uioSettingsSectionContent aria-label="Name" />
       </section>`,
      { status: "dirty" },
    );
    const form = el("form.block-settings-section__main");
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(el("form .block-settings-section__buttons button").getAttribute("type")).toBe("submit");
    expect(el("form .block-settings-section__controls input")).not.toBeNull();
    await submit(form);
    expect(log).toEqual(["save"]);
    await set("status", "idle");
    await submit(form);
    expect(log).toEqual(["save"]);
  });

  it("never saves a danger section, and draws its footer and actions slots", async () => {
    const { el, set } = await render(
      `<section uioSettingsSection title="Delete workspace" saveLabel="Save" [variant]="v.variant()">
         @if (v.slots()) { <a uioSettingsSectionActions id="docs">Docs</a> }
         @if (v.slots()) { <button uioSettingsSectionFooter id="delete">Delete</button> }
       </section>`,
      { variant: "danger", slots: true },
    );
    expectHasClasses(el(".block-settings-section__layout"), "card");
    expect(el(".block-settings-section__actions > #docs")).not.toBeNull();
    expect(el(".block-settings-section__footer-content > #delete")).not.toBeNull();
    expect(el(".block-settings-section__buttons, .block-settings-section__status")).toBeNull();
    await set("slots", false);
    expect(el(".block-settings-section__footer, .block-settings-section__actions")).toBeNull();
  });

  it("keeps a caller's name, and renders the same before the page loads", async () => {
    const { el, all } = await render(
      `<div uioSettingsSection title="Profile" aria-label="Your profile" saveLabel="Save"
         status="dirty" [statusMessages]="{ dirty: 'Unsaved' }"></div>`,
      {},
      { before: "mount" },
    );
    const host = el("[uiosettingssection]");
    expect(host.getAttribute("aria-label")).toBe("Your profile");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(statusLines(all)).toEqual([
      ["status", "Unsaved"],
      ["alert", ""],
    ]);
  });
});

// ── ServiceStatus ───────────────────────────────────────────────────────────

const STATE_LABELS = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};
const TICKS = [
  { state: "operational", label: "1 May: no downtime" },
  { state: "degraded", label: "2 May: slow" },
  { state: "no-data", label: "3 May: no data" },
  { state: "operational", label: "4 May: no downtime" },
];
const SERVICES = [
  {
    id: "api",
    name: "API",
    description: "Requests",
    state: "operational",
    uptime: "99.9%",
    ticks: TICKS,
  },
  { id: "web", name: "Website", state: "degraded" },
];
const INCIDENT = {
  id: "i1",
  title: "Slow requests",
  state: "degraded",
  status: "Resolved",
  services: ["API", "Website"],
  updates: [
    { status: "Resolved", text: "All clear.", date: "2 May", dateTime: "2026-05-02" },
    { status: "Investigating", text: "Looking.", date: "1 May" },
  ],
};

describe("UioServiceStatus", () => {
  it("renders React's defaults: the services, each state in words, a legend for the ticks", async () => {
    const { el, all } = await render(
      `<section uioServiceStatus aria-label="Status" [services]="v.services()" [stateLabels]="v.labels()"></section>`,
      { services: SERVICES, labels: STATE_LABELS },
    );
    const host = el("section");
    expectHasClasses(
      host,
      `block-section block-section--default block-section--padding-md ${blockServiceStatusStyles()}`,
    );
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(
      el(".section-header, .block-service-status__overall, .block-service-status__footer"),
    ).toBeNull();
    const services = all(".block-service-status__service");
    expect(
      services.map((s) => text(s.querySelector(".block-service-status__service-name"))),
    ).toEqual(["API", "Website"]);
    expect(text(services[0]!.querySelector(".tag"))).toBe("Operational");
    expect(services[0]!.querySelector(".tag svg")).not.toBeNull();
    expectHasClasses(services[1]!.querySelector(".tag")!, "tag--caution");
    expect(text(services[0]!.querySelector(".block-service-status__uptime"))).toBe("99.9%");
    const list = services[0]!.querySelector("ol.block-service-status__ticks")!;
    expect(list.getAttribute("aria-label")).toBe("API");
    const ticks = [...list.querySelectorAll("button")];
    expect(ticks.map((t) => t.getAttribute("aria-label"))).toEqual(TICKS.map((t) => t.label));
    expect(ticks[1]!.className).toBe(blockServiceTickStyles({ state: "degraded" }));
    // One stop in the tab order: the newest tick.
    expect(ticks.map((t) => t.tabIndex)).toEqual([-1, -1, -1, 0]);
    expect(services[1]!.querySelector("ol")).toBeNull();
    // The legend has the states the ticks show; no-data only with its label.
    expect(all(".block-service-status__legend-item").map(text)).toEqual([
      "Operational",
      "Degraded",
    ]);
    // No incidents and nothing to say about none: no group.
    expect(
      el(".block-service-status__group--incidents, .block-service-status__group--maintenance"),
    ).toBeNull();
  });

  it("draws the heading, the banner, the incidents and the maintenance", async () => {
    const { el, all, set } = await render(
      `<section uioServiceStatus title="System status" [headingLevel]="v.level()"
         [overall]="v.overall()" [services]="v.services()" servicesTitle="Services"
         [stateLabels]="v.labels()" noDataLabel="No data" [incidents]="v.incidents()"
         incidentsTitle="Past incidents" [maintenance]="v.maintenance()" [maintenanceTitle]="v.mt()"
         [legend]="v.legend()"></section>`,
      {
        level: 2,
        overall: {
          state: "operational",
          title: "All systems operational",
          description: "Nothing to report.",
          updated: "Updated 5 min ago",
          updatedDateTime: "2026-05-04T10:00",
        },
        services: SERVICES,
        labels: STATE_LABELS,
        incidents: [INCIDENT],
        maintenance: [{ ...INCIDENT, id: "m1", title: "Database upgrade", state: "maintenance" }],
        mt: "Maintenance",
        legend: undefined,
      },
    );
    const host = el("section");
    expect(text(labelOf(host))).toBe("System status");
    const banner = el(".block-service-status__overall");
    expect(text(banner.querySelector(".block-service-status__overall-title"))).toBe(
      "All systems operational",
    );
    expect(banner.querySelector("time")!.getAttribute("datetime")).toBe("2026-05-04T10:00");
    expect(all(".block-service-status__group-title").map((h) => `${h.tagName} ${text(h)}`)).toEqual(
      ["H3 Services", "H3 Past incidents", "H3 Maintenance"],
    );
    expect(all(".block-service-status__legend-item").map(text)).toEqual([
      "Operational",
      "Degraded",
      "No data",
    ]);
    const incident = el(".block-service-status__group--incidents .block-service-status__incident");
    expect(incident.querySelector("h4")).not.toBeNull();
    expect(text(incident.querySelector(".block-service-status__incident-services"))).toBe(
      "API, Website",
    );
    expect([...incident.querySelectorAll(".tag")].map(text)).toEqual(["Degraded", "Resolved"]);
    const updates = [...incident.querySelectorAll(".block-timeline__entry")];
    expect(updates).toHaveLength(2);
    expect(updates[0]!.querySelector("time")!.getAttribute("datetime")).toBe("2026-05-02");
    expect(updates[1]!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    await set("mt", undefined);
    // Without its title a group's items are a level up.
    expect(
      el(".block-service-status__group--maintenance .block-service-status__incident-title").tagName,
    ).toBe("H3");
    await set("legend", false);
    expect(el(".block-service-status__legend")).toBeNull();
    await set("maintenance", []);
    expect(el(".block-service-status__group--maintenance")).toBeNull();
  });

  it("says when there are no incidents, and draws its slots only when given", async () => {
    const { el, set } = await render(
      `<section uioServiceStatus title="Status" [services]="v.services()" [stateLabels]="v.labels()">
         @if (v.slots()) { <button uioServiceStatusActions id="subscribe">Subscribe</button> }
         @if (v.slots()) { <p uioServiceStatusNoIncidents id="none">No incidents.</p> }
         @if (v.slots()) { <a uioServiceStatusFooter id="history">History</a> }
       </section>`,
      { services: SERVICES, labels: STATE_LABELS, slots: true },
    );
    expect(el(".section-header__actions > #subscribe")).not.toBeNull();
    expect(
      el(".block-service-status__group--incidents > .block-service-status__empty > #none"),
    ).not.toBeNull();
    expect(el(".block-service-status__footer > #history")).not.toBeNull();
    await set("slots", false);
    expect(
      el(
        ".section-header__actions, .block-service-status__group--incidents, .block-service-status__footer",
      ),
    ).toBeNull();
  });

  it("moves the row's stop with the arrow keys, Home and End, and back when focus leaves", async () => {
    const ui = await render(
      `<section uioServiceStatus title="Status" [services]="v.services()" [stateLabels]="v.labels()"></section>
       <button id="after">After</button>`,
      { services: SERVICES, labels: STATE_LABELS },
    );
    const ticks = () => ui.all(".block-service-status__ticks button");
    const list = ui.el(".block-service-status__ticks");
    const stops = () => ticks().map((t) => t.tabIndex);
    ticks()[3]!.focus();
    await ui.settle();
    await ui.key(ticks()[3]!, "ArrowLeft");
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ui.settle();
    expect(stops()).toEqual([-1, -1, 0, -1]);
    expect(document.activeElement).toBe(ticks()[2]);
    await ui.key(ticks()[2]!, "Home");
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ui.settle();
    expect(document.activeElement).toBe(ticks()[0]);
    await ui.key(ticks()[0]!, "End");
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ui.settle();
    expect(document.activeElement).toBe(ticks()[3]);
    await ui.key(ticks()[3]!, "ArrowLeft");
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ui.settle();
    // Focus leaves the row: the stop goes back to the newest tick.
    ui.el("#after").focus();
    list.dispatchEvent(new FocusEvent("focusout", { relatedTarget: ui.el("#after") }));
    await ui.settle();
    expect(stops()).toEqual([-1, -1, -1, 0]);
  });

  it("renders the same before the page loads", async () => {
    const { el, all } = await render(
      `<section uioServiceStatus title="Status" [services]="v.services()" [stateLabels]="v.labels()"></section>`,
      { services: SERVICES, labels: STATE_LABELS },
      { before: "mount" },
    );
    expect(text(labelOf(el("section")))).toBe("Status");
    expect(all(".block-service-status__ticks button").map((t) => t.tabIndex)).toEqual([
      -1, -1, -1, 0,
    ]);
  });
});

// ── ResourcePage ────────────────────────────────────────────────────────────

const VIEWS = [
  { id: "all", label: "All", count: 12 },
  { id: "open", label: "Open" },
  { id: "paid", label: "Paid" },
];
const EDIT = {
  title: "Edit invoice",
  description: "Change it.",
  submitLabel: "Save",
  cancelLabel: "Cancel",
};
const REMOVE = {
  title: "Delete invoice?",
  description: "It can't be undone.",
  confirmLabel: "Delete",
  cancelLabel: "Keep",
};
const tabStates = (all: (s: string) => HTMLElement[]) =>
  all(".block-resource-page__views [data-part='trigger']").map((t) =>
    t.getAttribute("aria-selected"),
  );

describe("UioResourcePage", () => {
  it("renders React's defaults: an h1 in a PageHeader, the table in a region named by the title", async () => {
    const { el } = await render(
      `<section uioResourcePage title="Invoices"><table uioResourcePageTable id="table"></table></section>`,
    );
    const host = el("section");
    expectHasClasses(host, `${SECTION_NONE} ${blockResourcePageStyles({ state: "ready" })}`);
    expect(el(".block-section__inner").classList).toContain("block-container--full");
    // The page's heading is the page's: the section has no name of its own.
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(host.hasAttribute("title")).toBe(false);
    expect(el(".block-resource-page__header .page-header__title").tagName).toBe("H1");
    const region = el("section.block-resource-page__region");
    expect(region.getAttribute("aria-label")).toBe("Invoices");
    expect(region.hasAttribute("aria-busy")).toBe(false);
    expect(el(".block-resource-page__table > #table")).not.toBeNull();
    expect(
      el(
        ".block-resource-page__views, .block-resource-page__toolbar, " +
          ".block-resource-page__bulk, .block-resource-page__footer",
      ),
    ).toBeNull();
  });

  it("keeps its own view and search, and reports each change", async () => {
    const { el, all, log, click, type } = await render(
      `<section uioResourcePage title="Invoices" description="Every invoice."
         [views]="v.views()" defaultView="open" viewsLabel="Saved views"
         [search]="{ placeholder: 'Search invoices' }" defaultQuery="acme"
         (viewChange)="log.push(['view', $event])" (queryChange)="log.push(['query', $event])">
         <table uioResourcePageTable></table>
         <button uioResourcePageToolbar id="filter">Filter</button>
       </section>`,
      { views: VIEWS },
    );
    const group = el(".block-resource-page__views");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Saved views");
    expect(text(all(".block-resource-page__views [data-part='trigger']")[0])).toContain("12");
    expect(tabStates(all)).toEqual(["false", "true", "false"]);
    await click(all(".block-resource-page__views [data-part='trigger']")[2]!);
    expect(log).toEqual([["view", "paid"]]);
    expect(tabStates(all)).toEqual(["false", "false", "true"]);
    const search = el(".block-resource-page__search input") as HTMLInputElement;
    expect(search.getAttribute("aria-label")).toBe("Search");
    expect(search.getAttribute("placeholder")).toBe("Search invoices");
    expect(search.value).toBe("acme");
    await type(search, "acme ltd");
    expect(log[1]).toEqual(["query", "acme ltd"]);
    expect(el(".block-resource-page__tools > #filter")).not.toBeNull();
  });

  it("holds a bound view until the caller moves it", async () => {
    const { all, log, click, set } = await render(
      `<section uioResourcePage title="Invoices" [views]="v.views()" [view]="v.view()"
         (viewChange)="log.push($event)"><table uioResourcePageTable></table></section>`,
      { views: VIEWS, view: "paid" },
    );
    expect(tabStates(all)).toEqual(["false", "false", "true"]);
    await click(all(".block-resource-page__views [data-part='trigger']")[0]!);
    expect(log).toEqual(["all"]);
    expect(tabStates(all)).toEqual(["false", "false", "true"]);
    await set("view", "all");
    expect(tabStates(all)).toEqual(["true", "false", "false"]);
  });

  it("shows the bulk bar's live region from a count of 0, and its words, actions and clear over 0", async () => {
    const { el, log, click, set } = await render(
      `<section uioResourcePage title="Invoices" [selectedCount]="v.count()" clearSelectionLabel="Clear"
         selectedLabel="{count} chosen" (bulkClear)="log.push('clear')">
         <table uioResourcePageTable></table>
         <button uioResourcePageBulkActions id="archive">Archive</button>
       </section>`,
      { count: 0 },
    );
    const bar = el(".block-resource-page__bulk");
    expect(bar.classList).not.toContain("block-resource-page__bulk--active");
    const status = el(".block-resource-page__count");
    expect(status.getAttribute("role")).toBe("status");
    expect(text(status)).toBe("");
    expect(el(".block-resource-page__bulk-actions, .block-resource-page__clear")).toBeNull();
    await set("count", 3);
    expect(bar.classList).toContain("block-resource-page__bulk--active");
    expect(text(status)).toBe("3 chosen");
    expect(el(".block-resource-page__bulk-actions > #archive")).not.toBeNull();
    const clear = el("button.block-resource-page__clear");
    expectHasClasses(clear, "btn--ghost btn--sm");
    await click(clear);
    expect(log).toEqual(["clear"]);
    await set("count", undefined);
    expect(el(".block-resource-page__bulk")).toBeNull();
  });

  it("puts a state's slot in the table's place, and keeps the table for a state without one", async () => {
    const { el, set } = await render(
      `<section uioResourcePage title="Invoices" [state]="v.state()" tableLabel="Invoice list">
         <table uioResourcePageTable id="table"></table>
         <p uioResourcePageEmpty id="empty">None yet</p>
         <p uioResourcePageError id="error">Failed</p>
         <nav uioResourcePageFooter id="pages">1 2 3</nav>
       </section>`,
      { state: "ready" },
    );
    const region = el(".block-resource-page__region");
    expect(region.getAttribute("aria-label")).toBe("Invoice list");
    expect(el(".block-resource-page__footer > #pages")).not.toBeNull();
    await set("state", "loading");
    expectHasClasses(el("section"), blockResourcePageStyles({ state: "loading" }));
    expect(region.getAttribute("aria-busy")).toBe("true");
    // No loading slot: the table stays.
    expect(el(".block-resource-page__table > #table")).not.toBeNull();
    await set("state", "empty");
    expect(region.hasAttribute("aria-busy")).toBe(false);
    expect(el(".block-resource-page__state--empty > #empty")).not.toBeNull();
    expect(el("#table")).toBeNull();
    await set("state", "error");
    expect(el(".block-resource-page__state--error > #error")).not.toBeNull();
  });

  it("opens the edit sheet only once mounted and while open, and hands focus back on close", async () => {
    const ui = await render(
      `<section uioResourcePage title="Invoices" [panel]="v.panel()" [edit]="v.edit()" [remove]="v.remove()"
         (panelChange)="v.panel.set($event); log.push($event)" (editSubmit)="log.push('submit')"
         (removeConfirm)="log.push('confirm')">
         <button uioResourcePageActions id="open" (click)="v.panel.set('edit')">Edit</button>
         <table uioResourcePageTable></table>
         <form uioResourcePageEditContent id="form"><input aria-label="Amount" /></form>
       </section>`,
      { panel: "none", edit: EDIT, remove: REMOVE },
    );
    const { el, log, click, set } = ui;
    expect(el(".block-resource-page__sheet, [role='alertdialog']")).toBeNull();
    el("#open").focus();
    await click(el("#open"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    await ui.settle();
    const sheet = el(".block-resource-page__sheet");
    expect(sheet).not.toBeNull();
    expect(text(sheet.querySelector(".block-resource-page__sheet-head"))).toContain("Edit invoice");
    expect(text(sheet.querySelector(".block-resource-page__sheet-head"))).toContain("Change it.");
    expect(sheet.querySelector(".block-resource-page__sheet-body > #form")).not.toBeNull();
    const [cancel, save] = [...sheet.querySelectorAll<HTMLElement>(".dialog__footer button")];
    expect(text(cancel)).toBe("Cancel");
    expectHasClasses(save!, "btn--primary");
    // Saving doesn't close the sheet.
    await click(save!);
    expect(log).toEqual(["submit"]);
    expect(el(".block-resource-page__sheet")).not.toBeNull();
    await set("edit", { ...EDIT, submitting: true });
    expect(save!.getAttribute("aria-busy")).toBe("true");
    await click(cancel!);
    expect(log).toEqual(["submit", "none"]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await ui.settle();
    expect(el(".block-resource-page__sheet")).toBeNull();
    expect(document.activeElement).toBe(el("#open"));
  });

  it("confirms a delete in an AlertDialog, which then closes", async () => {
    const ui = await render(
      `<section uioResourcePage title="Invoices" [defaultPanel]="'delete'" [remove]="v.remove()"
         (panelChange)="log.push($event)" (removeConfirm)="log.push('confirm')">
         <table uioResourcePageTable></table>
       </section>`,
      { remove: REMOVE },
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    await ui.settle();
    // The library AlertDialog takes no class for its content (see the report).
    const dialog = ui.el("[role='alertdialog']");
    expect(dialog).not.toBeNull();
    expect(text(dialog)).toContain("Delete invoice?");
    expect(text(dialog)).toContain("It can't be undone.");
    const [keep, remove] = [...dialog.querySelectorAll<HTMLElement>(".dialog__footer button")];
    expect(text(keep)).toBe("Keep");
    expectHasClasses(remove!, "btn--destructive");
    await ui.click(remove!);
    expect(ui.log).toEqual(["confirm", "none"]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await ui.settle();
    expect(ui.el("[role='alertdialog']")).toBeNull();
  });

  it("opens nothing for a panel without its object, and nothing before the page loads", async () => {
    const { el } = await render(
      `<section uioResourcePage title="Invoices" defaultPanel="edit" [remove]="v.remove()">
         <table uioResourcePageTable></table>
       </section>`,
      { remove: REMOVE },
    );
    expect(el(".block-resource-page__sheet, [role='alertdialog']")).toBeNull();
    TestBed.resetTestingModule();
    document.body.innerHTML = "";
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const before = await render(
      `<section uioResourcePage title="Invoices" defaultPanel="delete" [remove]="v.remove()">
         <table uioResourcePageTable></table>
       </section>`,
      { remove: REMOVE },
      { before: "mount" },
    );
    expect(before.el("[role='alertdialog']")).toBeNull();
    expect(before.el(".page-header__title")).not.toBeNull();
  });
});

// ── AuthForm ────────────────────────────────────────────────────────────────

const LABELS = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
  code: "Code",
};
const cell = (name: string) => `[data-auth-field="${name}"]`;
const control = (name: string) => `${cell(name)} .field__control`;
const boxes = (all: (s: string) => HTMLElement[], name = "code") =>
  all(`${cell(name)} .pin-input__cell`);
const fieldError = (el: (s: string) => HTMLElement, name: string) =>
  text(el(`${cell(name)} .field-error`));

describe("UioAuthForm", () => {
  it("renders React's defaults: a sign-in card, an h1 centred, the mode's fields", async () => {
    const { el, all } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"></section>`,
      { labels: LABELS },
    );
    const host = el("section");
    expectHasClasses(
      host,
      `${SECTION_NONE} ${blockAuthFormStyles({ layout: "centered", mode: "sign-in", mediaPosition: "end", fill: false })}`,
    );
    expect(el(".block-section__inner").classList).toContain("block-container--full");
    const title = labelOf(host)!;
    expect(title.closest("h1")).not.toBeNull();
    expect(text(title)).toBe("Sign in");
    expect(host.hasAttribute("title")).toBe(false);
    expectHasClasses(
      el(".block-auth-form__main > .block-auth-form__panel"),
      "card card--padding-none",
    );
    expectHasClasses(
      el(".block-auth-form__header .section-header"),
      "section-header--center section-header--lg",
    );
    const form = el("form.block-auth-form__form");
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(all(".block-auth-form__field").map((f) => f.dataset["authField"])).toEqual([
      "email",
      "password",
    ]);
    expectHasClasses(el(cell("email")), "block-auth-form__field block-auth-form__field--email");
    expect(el(control("email")).getAttribute("type")).toBe("email");
    expect(el(control("email")).getAttribute("autocomplete")).toBe("username");
    expect(el(control("password")).getAttribute("type")).toBe("password");
    expect(el(control("password")).getAttribute("autocomplete")).toBe("current-password");
    const submit = el(".block-auth-form__submit button");
    expect(submit.getAttribute("type")).toBe("submit");
    expect(text(submit)).toBe("Sign in");
    expect(
      el(
        ".block-auth-form__remember, .block-auth-form__providers, .block-auth-form__footer, " +
          ".block-auth-form__alert, .block-auth-form__result, .block-auth-form__media, .block-auth-form__logo",
      ),
    ).toBeNull();
  });

  it("draws each mode's fields, and a caller's own list with labels laid over it", async () => {
    const { el, all, set } = await render(
      `<section uioAuthForm [mode]="v.mode()" title="Account" submitLabel="Go" [labels]="v.labels()"
         [fields]="v.fields()"></section>`,
      { mode: "sign-up", labels: LABELS, fields: undefined },
    );
    const names = () => all(".block-auth-form__field").map((f) => f.dataset["authField"]);
    expect(names()).toEqual(["name", "email", "password"]);
    await set("mode", "forgot-password");
    expect(names()).toEqual(["email"]);
    await set("mode", "reset-password");
    expect(names()).toEqual(["password", "confirm"]);
    await set("mode", "verify");
    expect(names()).toEqual(["code"]);
    expectHasClasses(el(cell("code")), "block-auth-form__field--code");
    expect(boxes(all)).toHaveLength(6);
    expect(boxes(all)[0]!.getAttribute("autocomplete")).toBe("one-time-code");
    await set("fields", [
      {
        name: "handle",
        label: "Username",
        description: "Letters.",
        placeholder: "vinny",
        required: true,
      },
      { name: "pin", label: "PIN", type: "code", length: 4 },
      { name: "handle", label: "Again" },
    ]);
    await set("labels", { pin: "Your PIN" });
    expect(names()).toEqual(["handle", "pin"]);
    expect(el(control("handle")).getAttribute("placeholder")).toBe("vinny");
    expect(text(el(`${cell("handle")} .field__description`))).toBe("Letters.");
    expect(boxes(all, "pin")).toHaveLength(4);
    expect(boxes(all, "pin")[0]!.getAttribute("autocomplete")).toBe("off");
    expect(text(el(`${cell("pin")} label`))).toBe("Your PIN");
  });

  it("takes the split layout with its media, the heading's axes, tone and fill", async () => {
    const { el, set } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [layout]="v.layout()" mediaPosition="start" fill tone="subtle" description="Welcome back."
         [headingLevel]="2">
         <div uioAuthFormMedia id="media">Photo</div>
         <span uioAuthFormLogo id="logo">Logo</span>
       </section>`,
      { labels: LABELS, layout: "split" },
    );
    const host = el("section");
    expectHasClasses(
      host,
      `block-section--subtle ${blockAuthFormStyles({ layout: "split", mode: "sign-in", mediaPosition: "start", fill: true })}`,
    );
    const panel = el(".block-auth-form__main > .block-auth-form__panel");
    expect(panel.classList).not.toContain("card");
    expect(
      el(".block-auth-form__layout > .block-auth-form__main + .block-auth-form__media > #media"),
    ).not.toBeNull();
    expect(el(".section-header").classList).not.toContain("section-header--center");
    expect(labelOf(host)!.closest("h2")).not.toBeNull();
    expect(text(el(".section-header__description"))).toBe("Welcome back.");
    expect(el(".block-auth-form__header > .block-auth-form__logo > #logo")).not.toBeNull();
    await set("layout", "centered");
    expect(el(".block-auth-form__media")).toBeNull();
  });

  it("keeps what is typed, and submits the mode, the values and the remember box", async () => {
    const ui = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [defaultValues]="{ email: 'vinny@example.com', password: 'ignored' }"
         [remember]="{ label: 'Keep me signed in', defaultChecked: true }"
         (valuesChange)="log.push($event)" (authSubmit)="log.push({ sent: $event })"></section>`,
      { labels: LABELS },
    );
    const { el, log, type, click, submit } = ui;
    expect((el(control("email")) as HTMLInputElement).value).toBe("vinny@example.com");
    // A default for a password is dropped.
    expect((el(control("password")) as HTMLInputElement).value).toBe("");
    const remember = el(".block-auth-form__remember input") as HTMLInputElement;
    expect(remember.getAttribute("name")).toBe("remember");
    expect(remember.checked).toBe(true);
    await type(el(control("password")), "swordfish");
    expect(log[0]).toEqual({ email: "vinny@example.com", password: "swordfish" });
    await click(remember);
    await submit(el("form.block-auth-form__form"));
    expect(log[1]).toEqual({
      sent: {
        mode: "sign-in",
        values: { email: "vinny@example.com", password: "swordfish" },
        remember: false,
      },
    });
  });

  it("holds bound values until the caller changes them", async () => {
    const { el, log, type, set, settle } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [values]="v.values()" (valuesChange)="log.push($event)"></section>`,
      { labels: LABELS, values: { email: "a@example.com", password: "one" } },
    );
    // Once mounted the caller's password shows.
    expect((el(control("password")) as HTMLInputElement).value).toBe("one");
    await type(el(control("email")), "b@example.com");
    await new Promise((resolve) => setTimeout(resolve, 10));
    await settle();
    expect(log).toEqual([{ email: "b@example.com", password: "one" }]);
    expect((el(control("email")) as HTMLInputElement).value).toBe("a@example.com");
    await set("values", { email: "b@example.com", password: "two" });
    expect((el(control("email")) as HTMLInputElement).value).toBe("b@example.com");
    expect((el(control("password")) as HTMLInputElement).value).toBe("two");
  });

  it("stops a submit with errors, says each, focuses the first, and lets each go as it changes", async () => {
    const { el, log, type, submit, set } = await render(
      `<section uioAuthForm mode="reset-password" title="Reset" submitLabel="Save" [labels]="v.labels()"
         [messages]="{ required: 'Needed' }" [errors]="v.errors()" (authSubmit)="log.push($event)"></section>`,
      { labels: LABELS, errors: { password: "Too common." } },
    );
    expect(fieldError(el, "password")).toBe("Too common.");
    await submit(el("form.block-auth-form__form"));
    expect(log).toEqual([]);
    // The caller's error stands over the block's own.
    expect(fieldError(el, "password")).toBe("Too common.");
    expect(fieldError(el, "confirm")).toBe("Needed");
    expect(document.activeElement).toBe(el(control("password")));
    await type(el(control("password")), "swordfish");
    expect(el(`${cell("password")} .field-error`)).toBeNull();
    await type(el(control("confirm")), "swordfisk");
    await submit(el("form.block-auth-form__form"));
    expect(fieldError(el, "confirm")).toBe("The passwords do not match.");
    expect(document.activeElement).toBe(el(control("confirm")));
    await type(el(control("confirm")), "swordfish");
    await submit(el("form.block-auth-form__form"));
    expect(log).toEqual([
      { mode: "reset-password", values: { password: "swordfish", confirm: "swordfish" } },
    ]);
    await set("errors", { confirm: "Server says no." });
    expect(fieldError(el, "confirm")).toBe("Server says no.");
  });

  it("draws a code's error after its boxes, once, and focuses the first box", async () => {
    const { el, all, submit } = await render(
      `<section uioAuthForm mode="verify" title="Verify" submitLabel="Verify" [labels]="v.labels()"
         [errors]="v.errors()"></section>`,
      { labels: LABELS, errors: { code: "Expired." } },
    );
    const errors = all(`${cell("code")} .field-error`);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.getAttribute("role")).toBe("alert");
    expect(text(errors[0])).toBe("Expired.");
    expect(
      el(
        `${cell("code")} .pin-input + .field-error, ${cell("code")} [data-scope='pin-input'] + .field-error`,
      ),
    ).not.toBeNull();
    expect(boxes(all)[0]!.getAttribute("aria-invalid")).toBe("true");
    await submit(el("form.block-auth-form__form"));
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(boxes(all)[0]);
  });

  it("submits a code the reader completes, unless autoSubmit is off", async () => {
    const fields = [{ name: "code", label: "Code", type: "code", length: 4, required: true }];
    const ui = await render(
      `<section uioAuthForm mode="verify" title="Verify" submitLabel="Verify" [fields]="v.fields()"
         [autoSubmit]="v.auto()" (authSubmit)="log.push($event)"></section>`,
      { fields, auto: true },
    );
    const typeCode = async (digits: string) => {
      for (const [index, digit] of [...digits].entries()) {
        const box = boxes(ui.all)[index] as HTMLInputElement;
        box.focus();
        box.value = digit;
        box.dispatchEvent(
          new InputEvent("input", { bubbles: true, data: digit, inputType: "insertText" }),
        );
        await ui.settle();
      }
    };
    await typeCode("1234");
    expect(ui.log).toEqual([{ mode: "verify", values: { code: "1234" } }]);
    await ui.set("auto", false);
    await typeCode("5678");
    expect(ui.log).toHaveLength(1);
  });

  it("draws the field link, the strength meter, the resend button, providers, terms and the footer", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioAuthForm [mode]="v.mode()" title="Account" submitLabel="Go" [labels]="v.labels()"
         [fieldLink]="{ label: 'Forgot password?', href: '/forgot' }"
         [footerLink]="v.footer()" [providersLabel]="v.or()"
         [passwordStrength]="{ score: 2, label: 'Fair' }" strengthLabel="Strength: {label}"
         [resend]="{ label: 'Send a new code', note: 'In 30 seconds.' }" (resend)="log.push('resend')">
         <button uioAuthFormProviders id="passkey">Use a passkey</button>
         <p uioAuthFormTerms id="terms">Terms.</p>
       </section>`,
      {
        mode: "sign-up",
        labels: LABELS,
        footer: { text: "New here?", link: { label: "Create an account", href: "/sign-up" } },
        or: "or",
      },
    );
    // The first password's cell has the link, after the control.
    expectHasClasses(el(cell("password")), "block-auth-form__field--linked");
    const link = el(`${cell("password")} .block-auth-form__field-link a`);
    expect(link.getAttribute("href")).toBe("/forgot");
    expectHasClasses(link, "btn--link");
    const strength = el(`${cell("password")} .block-auth-form__strength`);
    expect(strength.getAttribute("data-score")).toBe("2");
    expect(strength.querySelector(".meter")!.className).toContain("warning");
    expect(strength.innerHTML).toContain('aria-label="Strength: Fair"');
    const word = strength.querySelector(".block-auth-form__strength-label")!;
    expect(word.getAttribute("aria-hidden")).toBe("true");
    expect(text(word)).toBe("Fair");
    expect(el("form > .block-auth-form__terms > #terms")).not.toBeNull();
    // Providers sit outside the form, after a labelled divider.
    const providers = el(".block-auth-form__providers");
    expect(providers.closest("form")).toBeNull();
    const divider = providers.querySelector(".divider")!;
    expect(text(divider)).toBe("or");
    expect(divider.hasAttribute("role")).toBe(false);
    expect(providers.querySelector(".block-auth-form__providers-list > #passkey")).not.toBeNull();
    const footer = el("p.block-auth-form__footer");
    expect(text(footer.querySelector(".block-auth-form__footer-text"))).toBe("New here?");
    expect(footer.querySelector("a")!.getAttribute("href")).toBe("/sign-up");
    // Only verifying has a resend button.
    expect(el(".block-auth-form__resend")).toBeNull();
    await set("or", undefined);
    expect(el(".block-auth-form__providers .divider").getAttribute("role")).toBe("separator");
    await set("mode", "verify");
    const resend = el(`${cell("code")} .block-auth-form__resend button`);
    expect(resend.getAttribute("type")).toBe("button");
    expect(text(el(".block-auth-form__resend-note"))).toBe("In 30 seconds.");
    await click(resend);
    expect(log).toEqual(["resend"]);
    // No password, no link.
    expect(el(".block-auth-form__field-link")).toBeNull();
    await set("footer", { link: { label: "Back", href: "/sign-in" } });
    expect(el(".block-auth-form__footer-text")).toBeNull();
  });

  it("keeps its footer link, and focus on it, when the link changes", async () => {
    // The footer's own click switching mode swaps "Sign up" for "Sign in"; the
    // link was drawn anew, so focus fell to the page. React's stays.
    const { el, set } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [footerLink]="v.footer()"></section>`,
      {
        labels: LABELS,
        footer: { text: "New here?", link: { label: "Sign up", href: "/sign-up" } },
      },
    );
    const link = el(".block-auth-form__footer a");
    link.focus();
    await set("footer", { text: "Have an account?", link: { label: "Sign in", href: "/sign-in" } });
    const now = el(".block-auth-form__footer a");
    expect(now).toBe(link);
    expect(now.textContent?.trim()).toBe("Sign in");
    expect(now.getAttribute("href")).toBe("/sign-in");
    expect(el(".block-auth-form__footer-text").textContent).toBe("Have an account?");
    expect(document.activeElement).toBe(link);
  });

  it("takes its links through ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [fieldLink]="{ label: 'Forgot password?', href: '/forgot' }"
         [footerLink]="{ link: { label: 'Join', href: '/join' } }">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { labels: LABELS },
    );
    const links = all("a.router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app/forgot", "/app/join"]);
    expectHasClasses(links[0]!, "btn--link");
  });

  it("is busy while submitting, shows its error, and gives way to its success", async () => {
    const ui = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         [status]="v.status()" [remember]="{ label: 'Remember' }" providersLabel="or"
         [footerLink]="{ link: { label: 'Back', href: '/' } }" (authSubmit)="log.push($event)">
         <span uioAuthFormErrorMessage id="failed">No match.</span>
         <span uioAuthFormSuccessMessage id="done">Signed in.</span>
         <button uioAuthFormProviders>Passkey</button>
       </section>`,
      { labels: LABELS, status: "idle" },
    );
    const { el, log, submit, set, type } = ui;
    await type(el(control("email")), "vinny@example.com");
    await type(el(control("password")), "swordfish");
    await set("status", "submitting");
    expect(el(".block-auth-form__submit button").getAttribute("aria-busy")).toBe("true");
    expect((el(control("email")) as HTMLInputElement).disabled).toBe(true);
    expect((el(".block-auth-form__remember input") as HTMLInputElement).disabled).toBe(true);
    await submit(el("form.block-auth-form__form"));
    expect(log).toEqual([]);
    await set("status", "error");
    const alert = el("form > .block-auth-form__alert:first-child .alert");
    expectHasClasses(alert, "alert--error");
    expect(alert.querySelector("#failed")).not.toBeNull();
    // An error keeps what was typed.
    expect((el(control("password")) as HTMLInputElement).value).toBe("swordfish");
    await set("status", "success");
    const result = el(".block-auth-form__result");
    expect(result.getAttribute("role")).toBe("status");
    expect(result.getAttribute("tabindex")).toBe("-1");
    expectHasClasses(result.querySelector(".alert")!, "alert--success");
    expect(result.querySelector("#done")).not.toBeNull();
    expect(document.activeElement).toBe(result);
    expect(el("form, .block-auth-form__providers")).toBeNull();
    expect(el(".block-auth-form__header, .block-auth-form__footer")).not.toBeNull();
    // The password is forgotten; the email is kept.
    await set("status", "idle");
    expect((el(control("password")) as HTMLInputElement).value).toBe("");
    expect((el(control("email")) as HTMLInputElement).value).toBe("vinny@example.com");
  });

  it("names itself by its title unless the caller does, and keeps secrets out of the server's markup", async () => {
    const { el, all } = await render(
      `<section uioAuthForm mode="sign-in" title="Sign in" submitLabel="Sign in" [labels]="v.labels()"
         aria-label="Sign in to the app" [values]="{ email: 'a@example.com', password: 'swordfish' }"
         [remember]="{ label: 'Remember', defaultChecked: true }"></section>`,
      { labels: LABELS },
      { before: "mount" },
    );
    const host = el("section");
    expect(host.getAttribute("aria-label")).toBe("Sign in to the app");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect((el(control("email")) as HTMLInputElement).value).toBe("a@example.com");
    expect((el(control("password")) as HTMLInputElement).value).toBe("");
    expect(document.body.innerHTML).not.toContain("swordfish");
    expect((all(".block-auth-form__remember input")[0] as HTMLInputElement).checked).toBe(true);
  });
});
