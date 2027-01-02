import { expect, test, type Page } from "@playwright/test";
import { inDialect, renderedIn } from "./mount.js";
import { SCENARIOS, type BrowserScenario } from "./scenarios/index.js";
import { hydrationUrl, type Framework } from "./hydrate/shared.js";

/**
 * Server-rendered, then hydrated: every scenario's first render, in every
 * library that has it.
 *
 * The other gates mount on the client, so a component whose server markup
 * differs from its first client render passes all of them and still breaks a
 * Next.js, Nuxt, SvelteKit or Angular SSR app: React and Svelte throw the
 * server's markup away and render again, Vue keeps a tree it no longer
 * matches, and Angular stops with the component half wired.
 *
 * Each page here is rendered by its framework's own server renderer and
 * hydrated by its own client (see hydrate/server.ts and the plugin in
 * vite.config.ts). What fails a test is a server render that failed, Angular's
 * included when it only logged an error and rendered on (#374, #375), anything
 * the framework says about hydration, any uncaught error while it hydrates, and
 * a name hydration took away: an `aria-labelledby` that pointed at an element
 * in the server's markup and points at nothing once hydrated, as every Angular
 * block's did while its ids were counted differently on the server and in the
 * browser (#247).
 *
 * One test per component, from its first scenario, plus the states below that
 * only a server render can get wrong: about 770 page loads. One per scenario
 * would be over 10,000, and most scenarios differ from the first only in the
 * steps after it, or in props that never touch what a server renders
 * differently. The steps are not replayed: a page that hydrated cleanly is a
 * client-rendered page from then on, which the other gates cover.
 */

function onePerComponent(scenarios: BrowserScenario[]): BrowserScenario[] {
  const seen = new Set<string>();
  return scenarios.filter((scenario) => {
    if (seen.has(scenario.component)) return false;
    seen.add(scenario.component);
    return true;
  });
}

/**
 * States a component renders differently before and after it mounts: an
 * overlay open from the start, whose content Vue teleports and Svelte portals.
 * Narrowed by the component filter like the scenarios are.
 */
const SERVER_STATES: BrowserScenario[] = [
  {
    component: "Tooltip",
    name: "open by default",
    props: { content: "Copy link", defaultOpen: true },
    steps: [],
    // Never compared: a hydration test reads only what the frameworks report.
    regions: ["#mount"],
  },
  // Placed from its trigger area's corner once it mounts (#363), which Next.js
  // tried on a positioner hydration had already replaced, and Angular on the
  // server, which has no layout to measure (#374).
  {
    component: "ContextMenu",
    name: "open by default",
    props: { defaultOpen: true },
    steps: [],
    regions: ["#mount"],
  },
  // Announces into live regions while open, which Angular built on the server,
  // where its elements cannot take them (#375).
  {
    component: "Combobox",
    name: "open by default",
    props: {
      options: [
        { value: "a", label: "Apple" },
        { value: "b", label: "Banana" },
      ],
      label: "Fruit",
      defaultValue: "b",
      defaultOpen: true,
    },
    steps: [],
    regions: ["#mount"],
  },
];
const components = new Set(SCENARIOS.map((scenario) => scenario.component));

/**
 * What each framework says when hydration goes wrong, in development builds:
 * React's recoverable errors (which the page reports as `[hydration]`) and its
 * attribute warnings, Vue's `Hydration … mismatch` warnings, Svelte's
 * `hydration_mismatch`, and Angular's NG0500–NG0507 hydration errors.
 */
const HYDRATION_PROBLEM = /\[hydration\]|hydrat(ion|ed) |hydration_|NG050\d/i;

async function hydrate(
  page: Page,
  framework: Framework,
  scenario: BrowserScenario,
): Promise<string[]> {
  const problems: string[] = [];
  page.on("console", (message) => {
    const text = message.text();
    if (message.type() !== "log" && message.type() !== "info" && HYDRATION_PROBLEM.test(text))
      problems.push(`${message.type()}: ${text}`);
  });
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  const url = hydrationUrl({
    framework,
    component: scenario.component,
    props: inDialect(scenario.props ?? {}, framework),
    dir: scenario.dir ?? "ltr",
  });
  const response = await page.goto(url);
  const html = (await response?.text()) ?? "";
  expect(
    response?.status(),
    `${framework} failed to render ${scenario.component} on the server:\n${html}`,
  ).toBe(200);
  const ready = await page
    .waitForSelector("html[data-parity-ready]", { timeout: 10_000 })
    .then(() => true)
    .catch(() => {
      problems.push(`${framework} never finished hydrating`);
      return false;
    });
  if (ready) problems.push(...(await namesLost(page, html)));
  return problems;
}

/**
 * The `aria-labelledby` references that point at nothing once hydrated but
 * pointed at an element in the server's markup. One that dangled in both is
 * the component's own business, and the a11y gate's.
 */
async function namesLost(page: Page, serverHtml: string): Promise<string[]> {
  return page.evaluate((html) => {
    const dangling = (root: Document) =>
      new Set(
        [...root.querySelectorAll("#mount [aria-labelledby]")].flatMap((element) =>
          (element.getAttribute("aria-labelledby") ?? "")
            .split(/\s+/)
            .filter((id) => id && !root.getElementById(id)),
        ),
      );
    const server = new DOMParser().parseFromString(html, "text/html");
    const before = dangling(server);
    const serverIds = new Set(
      [...server.querySelectorAll("#mount [aria-labelledby]")].flatMap((element) =>
        (element.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean),
      ),
    );
    return [...dangling(document)]
      .filter((id) => !before.has(id))
      .map((id) =>
        serverIds.size
          ? `aria-labelledby="${id}" points at nothing once hydrated; the server's referred to ${[...serverIds].join(", ")}`
          : `aria-labelledby="${id}" points at nothing once hydrated`,
      );
  }, serverHtml);
}

for (const scenario of [
  ...onePerComponent(SCENARIOS),
  ...SERVER_STATES.filter((state) => components.has(state.component)),
]) {
  for (const framework of renderedIn(scenario)) {
    test(`hydration ${framework}: ${scenario.component} › ${scenario.name}`, async ({ page }) => {
      expect(await hydrate(page, framework, scenario)).toEqual([]);
    });
  }
}

/**
 * A reader whose language is not the server's (#396). A date written with no
 * locale comes out in the server's language on the server and in the reader's
 * in the browser, so the two renders stop matching: React threw the server's
 * markup away and Vue reported a mismatch. These components write in the
 * LocaleProvider's locale, en-US without one, which both sides agree on.
 */
const WRITES_DATES = new Set(["Calendar", "DateInput", "DateRangeInput"]);

test.describe("in a German browser", () => {
  test.use({ locale: "de-DE" });

  for (const scenario of onePerComponent(SCENARIOS).filter((s) => WRITES_DATES.has(s.component))) {
    for (const framework of renderedIn(scenario)) {
      test(`hydration ${framework}: ${scenario.component} › ${scenario.name}, in a de-DE browser`, async ({
        page,
      }) => {
        const problems = await hydrate(page, framework, scenario);
        // Without it the case proves nothing: the page must really be German.
        const language = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().locale);
        expect(language).toBe("de-DE");
        expect(problems).toEqual([]);
      });
    }
  }
});
