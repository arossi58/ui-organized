// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import {
  ServiceStatus,
  worstServiceState,
  type ServiceStatusIncident,
  type ServiceStatusProps,
  type ServiceStatusService,
  type ServiceStatusState,
  type ServiceStatusTick,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Each tick's tooltip is a zag machine, which finds its parts by escaped id
// and measures them; jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
// Unmounted, not just removed: an open tooltip is portalled outside the host.
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  document.documentElement.removeAttribute("dir");
  document.head.querySelectorAll("style[data-test]").forEach((style) => style.remove());
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

const LABELS: Record<ServiceStatusState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

const tick = (state: ServiceStatusTick["state"], day: number): ServiceStatusTick => ({
  state,
  label: `${day} March: ${state}`,
});

const SERVICES: ServiceStatusService[] = [
  {
    id: "api",
    name: "API",
    description: "Requests from your apps.",
    state: "degraded",
    uptime: "99.62% uptime over 5 days",
    ticks: [
      tick("no-data", 1),
      tick("operational", 2),
      tick("major-outage", 3),
      tick("operational", 4),
      tick("degraded", 5),
    ],
  },
  { id: "dashboard", name: "Dashboard", state: "operational" },
];

const INCIDENTS: ServiceStatusIncident[] = [
  {
    id: "slow",
    title: "Slow API responses",
    state: "degraded",
    status: "Monitoring",
    services: ["API", "Dashboard"],
    updates: [
      {
        status: "Monitoring",
        text: "A fix is out.",
        date: "5 March, 14:20",
        dateTime: "2026-03-05T14:20:00Z",
      },
      { status: "Investigating", text: "Requests are slow.", date: "5 March, 14:00" },
    ],
  },
];

const BASE: ServiceStatusProps = { services: SERVICES, stateLabels: LABELS };

const ticks = (el: Element) => [
  ...el.querySelectorAll<HTMLButtonElement>(".block-service-status__tick"),
];
const stops = (el: Element) => ticks(el).map((button) => button.tabIndex);

/** Press a key on whatever has focus, as a keyboard does. */
async function press(key: string, init: KeyboardEventInit = {}) {
  let event!: KeyboardEvent;
  await act(async () => {
    event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    // A move leaves its tick now and arrives a task later.
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return event;
}

describe("ServiceStatus", () => {
  it("is a padded section with the services as a list, and nothing it wasn't given", async () => {
    const el = await render(<ServiceStatus {...BASE} legend={false} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-service-status",
    );
    expect(section.querySelector(":scope > .block-container--lg.block-section__inner")).not.toBe(
      null,
    );
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    const layout = section.querySelector(".block-service-status__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-service-status__group block-service-status__group--services",
    ]);
    const group = layout.firstElementChild!;
    expect([...group.children].map((c) => c.className)).toEqual(["block-service-status__services"]);
    expect(group.firstElementChild!.tagName).toBe("UL");
    expect(group.querySelectorAll(":scope > ul > li.block-service-status__service")).toHaveLength(
      2,
    );
    expect(el.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
  });

  it("names the section by its title and steps the group titles one level under it", async () => {
    const el = await render(
      <ServiceStatus
        {...BASE}
        eyebrow="Status"
        title="System status"
        description="How everything is doing."
        actions={<a href="#feed">Subscribe</a>}
        servicesTitle="Services"
        incidents={INCIDENTS}
        incidentsTitle="Incidents"
        maintenance={INCIDENTS}
        maintenanceTitle="Maintenance"
      />,
    );
    const section = el.querySelector("section")!;
    const title = section.querySelector("h2.section-header__title")!;
    expect(title.textContent).toBe("System status");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(section.querySelector(".section-header--lg .section-header__eyebrow")!.textContent).toBe(
      "Status",
    );
    expect(section.querySelector(".section-header__actions a")!.textContent).toBe("Subscribe");
    expect(
      [...section.querySelectorAll("h3.block-service-status__group-title")].map(
        (h) => h.textContent,
      ),
    ).toEqual(["Services", "Incidents", "Maintenance"]);
    expect(
      [...section.querySelectorAll("h4.block-service-status__incident-title")].map(
        (h) => h.textContent,
      ),
    ).toEqual(["Slow API responses", "Slow API responses"]);
  });

  it("keeps a caller's own name, and starts at headingLevel without a title", async () => {
    const el = await render(
      <ServiceStatus
        {...BASE}
        aria-label="Status"
        headingLevel={3}
        servicesTitle="Services"
        incidents={INCIDENTS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Status");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector("h3.block-service-status__group-title")!.textContent).toBe(
      "Services",
    );
    // The incidents have no group title, so an incident's is at the group's level.
    expect(section.querySelector("h3.block-service-status__incident-title")).not.toBeNull();
  });

  describe("overall", () => {
    it("draws the banner in its state's tone, with an icon, the words and a time", async () => {
      const el = await render(
        <ServiceStatus
          {...BASE}
          overall={{
            state: "major-outage",
            title: "The API is down",
            description: "A fix is going out.",
            updated: "Updated 1 minute ago",
            updatedDateTime: "2026-03-05T14:21:00Z",
          }}
        />,
      );
      const banner = el.querySelector(".block-service-status__layout")!.firstElementChild!;
      expect(banner.className).toBe(
        "block-service-status__overall block-service-status__overall--error",
      );
      expect([...banner.children].map((c) => c.className.split(" ")[0])).toEqual([
        "block-service-status__overall-icon",
        "block-service-status__overall-text",
        "block-service-status__updated",
      ]);
      expect(banner.querySelector(".block-service-status__overall-title")!.textContent).toBe(
        "The API is down",
      );
      expect(banner.querySelector(".block-service-status__overall-description")!.textContent).toBe(
        "A fix is going out.",
      );
      const time = banner.querySelector("time")!;
      expect(time.textContent).toBe("Updated 1 minute ago");
      expect(time.getAttribute("datetime")).toBe("2026-03-05T14:21:00Z");
      // Not a live region: a page that loads broken is not an interruption.
      expect(banner.hasAttribute("role")).toBe(false);
    });

    it("maps every state to a tone, and leaves out what it wasn't given", async () => {
      const tones: Record<ServiceStatusState, string> = {
        operational: "success",
        maintenance: "info",
        degraded: "caution",
        "partial-outage": "caution",
        "major-outage": "error",
      };
      for (const [state, tone] of Object.entries(tones)) {
        const el = await render(
          <ServiceStatus
            {...BASE}
            overall={{ state: state as ServiceStatusState, title: "Now" }}
          />,
        );
        const banner = el.querySelector(".block-service-status__overall")!;
        expect(banner.className, state).toContain(`block-service-status__overall--${tone}`);
        expect(banner.querySelector(".block-service-status__overall-description")).toBeNull();
        expect(banner.querySelector(".block-service-status__updated")).toBeNull();
        await act(async () => unmount!());
        host.remove();
      }
      unmount = undefined;
    });

    it("re-exports worstServiceState for a page working out the banner's state", () => {
      expect(worstServiceState(SERVICES)).toBe("degraded");
    });
  });

  describe("a service", () => {
    it("says its state in words, in a Tag with an icon", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      const [api, dashboard] = [...el.querySelectorAll(".block-service-status__service")];
      expect([...api!.children].map((c) => c.className.split(" ")[0])).toEqual([
        "block-service-status__service-head",
        "block-service-status__ticks",
        "block-service-status__uptime",
      ]);
      expect(api!.querySelector(".block-service-status__service-name")!.textContent).toBe("API");
      expect(api!.querySelector(".block-service-status__service-description")!.textContent).toBe(
        "Requests from your apps.",
      );
      const tag = api!.querySelector(".block-service-status__service-head > .tag")!;
      expect(tag.textContent).toBe("Degraded");
      expect(tag.className).toContain("tag--caution");
      expect(api!.querySelector(".block-service-status__uptime")!.textContent).toBe(
        "99.62% uptime over 5 days",
      );

      // No description, no ticks, no uptime: the name and the state alone.
      expect([...dashboard!.children].map((c) => c.className)).toEqual([
        "block-service-status__service-head",
      ]);
      const ok = dashboard!.querySelector(".tag")!;
      expect(ok.textContent).toBe("Operational");
      expect(ok.className).toContain("tag--success");
    });

    it("lists its history oldest first, each tick a button named by its label", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      const list = el.querySelector(".block-service-status__ticks")!;
      expect(list.tagName).toBe("OL");
      expect(list.getAttribute("aria-label")).toBe("API");
      expect(list.querySelectorAll(":scope > li.block-service-status__tick-item")).toHaveLength(5);
      expect(ticks(el).map((button) => button.getAttribute("aria-label"))).toEqual(
        SERVICES[0]!.ticks!.map((entry) => entry.label),
      );
      expect(ticks(el).map((button) => button.className)).toEqual([
        "block-service-status__tick block-service-status__tick--no-data",
        "block-service-status__tick block-service-status__tick--operational",
        "block-service-status__tick block-service-status__tick--major-outage",
        "block-service-status__tick block-service-status__tick--operational",
        "block-service-status__tick block-service-status__tick--degraded",
      ]);
      expect(ticks(el).every((button) => button.type === "button")).toBe(true);
    });

    it("is one tab stop, the newest tick, with the arrow keys, Home and End between ticks", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      expect(stops(el)).toEqual([-1, -1, -1, -1, 0]);
      await act(async () => ticks(el)[4]!.focus());

      expect((await press("ArrowLeft")).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(ticks(el)[3]);
      expect(stops(el)).toEqual([-1, -1, -1, 0, -1]);

      await press("Home");
      expect(document.activeElement).toBe(ticks(el)[0]);
      // Stopped at the end: the key is left alone.
      expect((await press("ArrowLeft")).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(ticks(el)[0]);

      await press("ArrowRight");
      expect(document.activeElement).toBe(ticks(el)[1]);
      await press("End");
      expect(document.activeElement).toBe(ticks(el)[4]);
      expect(stops(el)).toEqual([-1, -1, -1, -1, 0]);

      // Other keys, and a modified arrow, are the browser's.
      expect((await press("Enter")).defaultPrevented).toBe(false);
      expect((await press("ArrowLeft", { altKey: true })).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(ticks(el)[4]);
    });

    it("reverses the arrows right to left", async () => {
      document.documentElement.setAttribute("dir", "rtl");
      const el = await render(<ServiceStatus {...BASE} />);
      await act(async () => ticks(el)[4]!.focus());
      await press("ArrowRight");
      expect(document.activeElement).toBe(ticks(el)[3]);
      await press("ArrowLeft");
      expect(document.activeElement).toBe(ticks(el)[4]);
    });

    it("leaves a tick before it arrives at the next, and keeps the stop while between them", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      await act(async () => ticks(el)[4]!.focus());
      act(() => {
        document.activeElement!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
        );
      });
      // Between the two, focus is on the page, and the stop is the tick it is going to.
      expect(document.activeElement).toBe(document.body);
      expect(stops(el)).toEqual([-1, -1, -1, 0, -1]);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(document.activeElement).toBe(ticks(el)[3]);
      expect(stops(el)).toEqual([-1, -1, -1, 0, -1]);
    });

    it("follows a tick that takes focus, and goes back to the newest when focus leaves", async () => {
      const el = await render(
        <>
          <ServiceStatus {...BASE} />
          <button type="button">After</button>
        </>,
      );
      await act(async () => ticks(el)[1]!.focus());
      expect(stops(el)).toEqual([-1, 0, -1, -1, -1]);
      await act(async () => el.querySelector<HTMLElement>(":scope > button")!.focus());
      expect(stops(el)).toEqual([-1, -1, -1, -1, 0]);
    });

    it("never moves to a tick the stylesheet hides", async () => {
      const style = document.createElement("style");
      style.setAttribute("data-test", "");
      style.textContent =
        ".block-service-status__tick-item:nth-last-child(n + 4) { display: none; }";
      document.head.appendChild(style);
      const el = await render(<ServiceStatus {...BASE} />);
      await act(async () => ticks(el)[4]!.focus());
      await press("Home");
      expect(document.activeElement).toBe(ticks(el)[2]);
      expect((await press("ArrowLeft")).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(ticks(el)[2]);
    });

    it("says a tick's label in a tooltip as it takes focus from the keyboard", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      const newest = ticks(el)[4]!;
      await act(async () => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
        newest.focus();
      });
      const content = document.querySelector(
        '[data-scope="tooltip"][data-part="content"][data-state="open"]',
      );
      expect(content?.textContent).toBe("5 March: degraded");
    });
  });

  describe("legend", () => {
    const legend = (el: Element) =>
      [...el.querySelectorAll(".block-service-status__legend-item")].map((item) => [
        item.querySelector("span")!.className,
        item.textContent,
      ]);

    it("puts a word beside each colour the ticks use, best first, no data last", async () => {
      const el = await render(<ServiceStatus {...BASE} noDataLabel="No data" />);
      const list = el.querySelector(".block-service-status__legend")!;
      expect(list.tagName).toBe("UL");
      expect(list.previousElementSibling!.className).toBe("block-service-status__services");
      expect(legend(el)).toEqual([
        ["block-service-status__swatch block-service-status__swatch--operational", "Operational"],
        ["block-service-status__swatch block-service-status__swatch--degraded", "Degraded"],
        ["block-service-status__swatch block-service-status__swatch--major-outage", "Major outage"],
        ["block-service-status__swatch block-service-status__swatch--no-data", "No data"],
      ]);
      expect(
        [...list.querySelectorAll("span")].every((s) => s.getAttribute("aria-hidden") === "true"),
      ).toBe(true);
    });

    it("leaves no data out without a word for it", async () => {
      const el = await render(<ServiceStatus {...BASE} />);
      expect(legend(el).map(([, text]) => text)).toEqual([
        "Operational",
        "Degraded",
        "Major outage",
      ]);
    });

    it("is off when told, and when no service has ticks", async () => {
      let el = await render(<ServiceStatus {...BASE} legend={false} />);
      expect(el.querySelector(".block-service-status__legend")).toBeNull();
      await act(async () => unmount!());
      host.remove();
      el = await render(<ServiceStatus {...BASE} legend services={[SERVICES[1]!]} />);
      expect(el.querySelector(".block-service-status__legend")).toBeNull();
    });
  });

  describe("incidents and maintenance", () => {
    it("draws an incident as an article: its title, its state and status, its services, its updates", async () => {
      const el = await render(<ServiceStatus {...BASE} incidents={INCIDENTS} />);
      const group = el.querySelector(".block-service-status__group--incidents")!;
      const article = group.querySelector(
        ":scope > ul.block-service-status__incidents > li > article.block-service-status__incident",
      )!;
      expect([...article.children].map((c) => c.className.split(" ")[0])).toEqual([
        "block-service-status__incident-head",
        "block-service-status__incident-services",
        "block-timeline__list",
      ]);
      const tags = [...article.querySelectorAll(".block-service-status__incident-tags > .tag")];
      expect(tags.map((tag) => tag.textContent)).toEqual(["Degraded", "Monitoring"]);
      expect(tags[0]!.className).toContain("tag--caution");
      expect(tags[1]!.className).toContain("tag--neutral");
      expect(article.querySelector(".block-service-status__incident-services")!.textContent).toBe(
        "API, Dashboard",
      );
    });

    it("draws the updates as Timeline's entries, newest first, each with a time", async () => {
      const el = await render(<ServiceStatus {...BASE} incidents={INCIDENTS} />);
      const list = el.querySelector("ol.block-timeline__list")!;
      const entries = [...list.querySelectorAll(":scope > li.block-timeline__entry")];
      expect(entries).toHaveLength(2);
      const first = entries[0]!;
      expect(first.querySelector(".block-timeline__marker > .block-timeline__dot")).not.toBeNull();
      expect(
        [...first.querySelector(".block-timeline__body")!.children].map((c) => c.tagName),
      ).toEqual(["TIME", "P", "P"]);
      const time = first.querySelector("time.block-timeline__date")!;
      expect(time.textContent).toBe("5 March, 14:20");
      expect(time.getAttribute("datetime")).toBe("2026-03-05T14:20:00Z");
      expect(first.querySelector(".block-timeline__title")!.textContent).toBe("Monitoring");
      expect(first.querySelector(".block-timeline__description")!.textContent).toBe(
        "A fix is out.",
      );
      // No dateTime in the data: a time with no attribute.
      expect(entries[1]!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    });

    it("leaves out an incident's status, services and updates when it has none", async () => {
      const el = await render(
        <ServiceStatus
          {...BASE}
          incidents={[{ id: "bare", title: "Bare", state: "major-outage", updates: [] }]}
        />,
      );
      const article = el.querySelector(".block-service-status__incident")!;
      expect([...article.children].map((c) => c.className)).toEqual([
        "block-service-status__incident-head",
      ]);
      expect([...article.querySelectorAll(".tag")].map((tag) => tag.textContent)).toEqual([
        "Major outage",
      ]);
    });

    it("says there are none in the page's words, or draws no group at all", async () => {
      let el = await render(
        <ServiceStatus
          {...BASE}
          incidents={[]}
          incidentsTitle="Incidents"
          noIncidents="No incidents this week."
        />,
      );
      const group = el.querySelector(".block-service-status__group--incidents")!;
      expect([...group.children].map((c) => c.className.split(" ")[0])).toEqual([
        "block-service-status__group-title",
        "block-service-status__empty",
      ]);
      expect(group.querySelector(".block-service-status__empty")!.textContent).toBe(
        "No incidents this week.",
      );
      await act(async () => unmount!());
      host.remove();

      el = await render(
        <ServiceStatus {...BASE} incidents={[]} incidentsTitle="Incidents" maintenance={[]} />,
      );
      expect(el.querySelector(".block-service-status__group--incidents")).toBeNull();
      expect(el.querySelector(".block-service-status__group--maintenance")).toBeNull();
    });

    it("draws maintenance after the incidents, and the footer last", async () => {
      const el = await render(
        <ServiceStatus
          {...BASE}
          incidents={INCIDENTS}
          maintenance={[{ ...INCIDENTS[0]!, id: "upgrade", state: "maintenance" }]}
          maintenanceTitle="Scheduled maintenance"
          footer={<a href="#subscribe">Subscribe</a>}
        />,
      );
      const layout = el.querySelector(".block-service-status__layout")!;
      expect([...layout.children].map((c) => c.className.split(" ").pop())).toEqual([
        "block-service-status__group--services",
        "block-service-status__group--incidents",
        "block-service-status__group--maintenance",
        "block-service-status__footer",
      ]);
      const window = layout.querySelector(".block-service-status__group--maintenance .tag")!;
      expect(window.textContent).toBe("Maintenance");
      expect(window.className).toContain("tag--info");
      expect(layout.querySelector(".block-service-status__footer a")!.textContent).toBe(
        "Subscribe",
      );
    });
  });

  it("forwards its ref, takes render and className, and hands the section props on", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <ServiceStatus
        {...BASE}
        ref={ref}
        render={<main />}
        tone="inverse"
        padding="sm"
        width="md"
        className="mine"
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toContain("block-section--padding-sm");
    expect(root.className).toContain("block-service-status");
    expect(root.className).toContain("mine");
    expect(root.querySelector(".block-container--md")).not.toBeNull();
  });

  it("stamps the page's direction on its tooltips, and nothing else changes", () => {
    const ui = <ServiceStatus {...BASE} title="Status" incidents={INCIDENTS} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".block-service-status__tick")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <ServiceStatus
        {...BASE}
        title="System status"
        overall={{ state: "degraded", title: "The API is slow", updated: "Just now" }}
        servicesTitle="Services"
        noDataLabel="No data"
        incidents={INCIDENTS}
        incidentsTitle="Incidents"
        maintenance={INCIDENTS}
        maintenanceTitle="Maintenance"
        footer={<a href="#subscribe">Subscribe</a>}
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
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    expect(stops(host)).toEqual([-1, -1, -1, -1, 0]);
    await act(async () => root!.unmount());
    host.remove();
  });
});
