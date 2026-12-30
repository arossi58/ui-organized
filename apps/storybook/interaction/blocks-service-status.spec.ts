import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * ServiceStatus: what a screenshot cannot show.
 *
 * - A state is never colour alone: every service says its state in words, and
 *   every tick is named and says its label in a tooltip.
 * - A row of ticks is one stop in the tab order, the newest tick, and the
 *   arrow keys, Home and End move between its ticks, reversed right to left.
 * - A row shows its newest thirty ticks below 30rem, sixty below 45rem and
 *   all of them from there, on one line, and the keyboard reaches only those.
 * - Dates are machine-readable, and the headings step down in order.
 */

const DEFAULT = "components-app-blocks-servicestatus--default";
const INCIDENT = "components-app-blocks-servicestatus--incident";

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const tip = (page: Page) =>
  page.locator('[data-scope="tooltip"][data-part="content"][data-state="open"]');
const row = (page: Page, name: string) => page.getByRole("list", { name, exact: true });
const focusedLabel = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null);

storyTest(DEFAULT, "names the section, and says every service's state in words", async (page) => {
  const section = page.getByRole("region", { name: "System status" });
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("System status");
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(["Services", "Incidents"]);
  await expect(section.locator(".block-service-status__overall-title")).toHaveText(
    "All systems operational",
  );
  await expect(section.locator(".block-service-status__updated time")).toHaveAttribute(
    "datetime",
    "2026-03-31T15:02:00Z",
  );
  await expect(section.locator(".block-service-status__service .tag")).toHaveText([
    "Operational",
    "Operational",
    "Operational",
  ]);
  await expect(section.locator(".block-service-status__empty")).toHaveText(
    "No incidents in the last 14 days.",
  );
  // The legend names every colour the ticks use.
  await expect(section.locator(".block-service-status__legend-item")).toHaveText([
    "Operational",
    "Maintenance",
    "Degraded",
    "Partial outage",
  ]);
});

storyTest(DEFAULT, "names each tick and says its label in a tooltip on hover", async (page) => {
  const api = row(page, "API");
  await expect(api.getByRole("listitem")).toHaveCount(90);
  const slow = api.getByRole("button", { name: "11 February: Slow for 14 minutes" });
  await expect(slow).toHaveClass(/block-service-status__tick--degraded/);
  await slow.hover();
  await expect(tip(page)).toHaveText("11 February: Slow for 14 minutes");
  await page.mouse.move(0, 0);
  await expect(tip(page)).toHaveCount(0);
});

storyTest(DEFAULT, "is one tab stop a row, with the arrow keys between ticks", async (page) => {
  test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
  const api = row(page, "API");
  const dashboard = row(page, "Dashboard");
  expect(await api.locator('button[tabindex="0"]').count()).toBe(1);

  // Tab lands on the newest tick, and its tooltip opens.
  await page.keyboard.press("Tab");
  await expect.poll(() => focusedLabel(page)).toBe("31 March: No downtime");
  await expect(api.getByRole("button", { name: "31 March: No downtime" })).toBeFocused();
  await expect(tip(page)).toHaveText("31 March: No downtime");

  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => focusedLabel(page)).toBe("30 March: No downtime");
  await expect(tip(page)).toHaveText("30 March: No downtime");
  await page.keyboard.press("Home");
  await expect.poll(() => focusedLabel(page)).toBe("1 January: No downtime");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => focusedLabel(page)).toBe("1 January: No downtime");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => focusedLabel(page)).toBe("2 January: No downtime");

  // The next Tab leaves the row for the next one's newest tick, not its neighbour.
  await page.keyboard.press("Tab");
  await expect(dashboard.getByRole("button", { name: "31 March: No downtime" })).toBeFocused();
  // And the row it left is back to its newest tick.
  await expect(api.locator('button[tabindex="0"]')).toHaveAttribute(
    "aria-label",
    "31 March: No downtime",
  );
  await page.keyboard.press("Shift+Tab");
  await expect(api.getByRole("button", { name: "31 March: No downtime" })).toBeFocused();
});

storyTest(
  DEFAULT,
  "reverses the arrow keys right to left",
  async (page) => {
    const newest = row(page, "API").getByRole("button", { name: "31 March: No downtime" });
    await newest.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => focusedLabel(page)).toBe("30 March: No downtime");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => focusedLabel(page)).toBe("31 March: No downtime");
    // The newest tick is at the row's left edge.
    const edges = await row(page, "API").evaluate((list) => {
      const box = list.getBoundingClientRect();
      const last = list.lastElementChild!.getBoundingClientRect();
      return Math.abs(last.left - box.left);
    });
    expect(edges).toBeLessThanOrEqual(1);
  },
  { dir: "rtl" },
);

storyTest(
  DEFAULT,
  "shows the newest thirty, sixty or all of a row's ticks, on one line",
  async (page) => {
    const shown = () =>
      row(page, "API").evaluate((list) => {
        const boxes = [...list.children]
          .map((item) => item.getBoundingClientRect())
          .filter((box) => box.width > 0);
        return {
          count: boxes.length,
          narrowest: Math.min(...boxes.map((box) => box.width)),
          oneLine: new Set(boxes.map((box) => Math.round(box.top))).size === 1,
          inside: boxes.every((box) => box.right <= list.getBoundingClientRect().right + 0.5),
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

    for (const [width, count] of [
      [390, 30],
      [600, 60],
      [1280, 90],
    ] as const) {
      await resize(page, width);
      const ticks = await shown();
      expect(ticks.count, String(width)).toBe(count);
      expect(ticks.narrowest, String(width)).toBeGreaterThanOrEqual(4);
      expect(ticks.oneLine, String(width)).toBe(true);
      expect(ticks.inside, String(width)).toBe(true);
      expect(ticks.pageOverflow, String(width)).toBe(false);
    }

    // Narrow, Home stops at the oldest tick the row still shows.
    await resize(page, 390);
    await row(page, "API").getByRole("button", { name: "31 March: No downtime" }).focus();
    await page.keyboard.press("Home");
    await expect.poll(() => focusedLabel(page)).toBe("2 March: No downtime");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => focusedLabel(page)).toBe("2 March: No downtime");
  },
);

storyTest(
  INCIDENT,
  "tints the banner for the worst state and tells each incident's story",
  async (page) => {
    const section = page.getByRole("region", { name: "System status" });
    await expect(section.locator(".block-service-status__overall")).toHaveClass(
      /block-service-status__overall--error/,
    );
    await expect(section.locator(".block-service-status__service .tag")).toHaveText([
      "Degraded",
      "Operational",
      "Major outage",
      "Partial outage",
      "Maintenance",
    ]);
    await expect(section.locator(".block-service-status__legend-item")).toHaveText([
      "Operational",
      "Maintenance",
      "Degraded",
      "Partial outage",
      "Major outage",
      "No data",
    ]);
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Services",
      "Incidents",
      "Scheduled maintenance",
    ]);
    await expect(section.getByRole("heading", { level: 4 })).toHaveText([
      "Webhook deliveries delayed",
      "Slow API responses",
      "Search index upgrade",
    ]);

    const incident = section.getByRole("article").first();
    await expect(incident.locator(".tag")).toHaveText(["Major outage", "Monitoring"]);
    await expect(incident.locator(".block-service-status__incident-services")).toHaveText(
      "Webhooks, API",
    );
    // Newest first, each a dated entry on Timeline's line.
    await expect(incident.locator(".block-timeline__title")).toHaveText([
      "Monitoring",
      "Identified",
      "Investigating",
    ]);
    await expect(incident.locator("time").first()).toHaveAttribute(
      "datetime",
      "2026-03-31T14:20:00Z",
    );
    const marker = await incident.locator(".block-timeline__marker").first().boundingBox();
    expect(Math.round(marker!.width)).toBe(24);
    await expect(section.getByRole("button", { name: "Subscribe to updates" })).toBeVisible();
  },
);

storyTest(INCIDENT, "gives five states five tick colours, and no data a sixth", async (page) => {
  const colours = await page
    .locator(".block-service-status__legend")
    .evaluate((legend) =>
      [...legend.querySelectorAll(".block-service-status__swatch")].map(
        (swatch) => getComputedStyle(swatch).backgroundColor,
      ),
    );
  expect(colours).toHaveLength(6);
  expect(new Set(colours).size).toBe(6);
});

storyTest(INCIDENT, "gives every state its own shape in forced colours (#381)", async (page) => {
  // High contrast has two colours to give, so a state is a bar that drops as
  // availability does: its fill in thirds of the tick, from the bottom, and
  // its outline. The legend draws each state as the ticks do.
  await page.emulateMedia({ forcedColors: "active" });
  const shapes = await page
    .locator(".block-service-status")
    .first()
    .evaluate((root) => {
      const shape = (el: Element, kind: "tick" | "swatch") => {
        const prefix = `block-service-status__${kind}--`;
        const state = [...el.classList]
          .find((name) => name.startsWith(prefix))!
          .slice(prefix.length);
        const fill = getComputedStyle(el, "::before");
        const box = getComputedStyle(el);
        return {
          state,
          thirds: Math.round((parseFloat(fill.height) / el.getBoundingClientRect().height) * 3),
          outline: box.borderTopWidth === "0px" ? "none" : box.borderTopStyle,
          fill: fill.backgroundColor,
        };
      };
      return {
        legend: [...root.querySelectorAll(".block-service-status__swatch")].map((el) =>
          shape(el, "swatch"),
        ),
        ticks: [...root.querySelectorAll(".block-service-status__tick")].map((el) =>
          shape(el, "tick"),
        ),
      };
    });
  const byState = Object.fromEntries(
    shapes.legend.map(({ state, thirds, outline }) => [state, { thirds, outline }]),
  );
  expect(byState).toEqual({
    operational: { thirds: 3, outline: "none" },
    degraded: { thirds: 2, outline: "none" },
    "partial-outage": { thirds: 1, outline: "none" },
    "major-outage": { thirds: 0, outline: "solid" },
    maintenance: { thirds: 0, outline: "dashed" },
    "no-data": { thirds: 3, outline: "none" },
  });
  // No data is the one full bar in another colour.
  const fills = Object.fromEntries(shapes.legend.map(({ state, fill }) => [state, fill]));
  expect(fills["no-data"]).not.toBe(fills.operational);
  // Every tick is drawn as the legend draws its state.
  expect(shapes.ticks.length).toBeGreaterThan(0);
  for (const { state, thirds, outline } of shapes.ticks) {
    expect({ state, thirds, outline }).toEqual({ state, ...byState[state] });
  }
});

storyTest(
  "components-app-blocks-servicestatus--services-only",
  "draws no ticks and no legend for services without a history",
  async (page) => {
    const section = page.getByRole("region", { name: "System status" });
    await expect(section.locator(".block-service-status__service")).toHaveCount(5);
    await expect(section.locator(".block-service-status__ticks")).toHaveCount(0);
    await expect(section.locator(".block-service-status__legend")).toHaveCount(0);
    await expect(section.getByRole("button")).toHaveCount(0);
  },
);

storyTest(
  "components-app-blocks-servicestatus--inverse",
  "takes the page's other mode, banner included",
  async (page) => {
    const root = page.locator('[data-testid="service-status-inverse"]');
    await expect(root).toHaveAttribute("data-tone", "inverse");
    const colours = await root.evaluate((el) => {
      const lightness = (colour: string) => {
        const [r = 0, g = 0, b = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);
        return (r + g + b) / 3;
      };
      const of = (selector: string) => getComputedStyle(el.querySelector(selector)!);
      return {
        surface: lightness(getComputedStyle(el).backgroundColor),
        name: lightness(of(".block-service-status__service-name").color),
        banner: lightness(of(".block-service-status__overall").backgroundColor),
        bannerTitle: lightness(of(".block-service-status__overall-title").color),
      };
    });
    expect(colours.surface).toBeLessThan(80);
    expect(colours.name).toBeGreaterThan(180);
    expect(colours.banner).toBeLessThan(120);
    expect(colours.bannerTitle).toBeGreaterThan(180);
  },
);
