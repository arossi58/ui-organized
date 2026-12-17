#!/usr/bin/env node
/**
 * Release gate for the marketing blocks: does a block survive a **production**
 * build, with its stylesheet and the inverse rules it depends on?
 *
 * Usage: `node scripts/smoke-blocks.mjs [framework]`, one entry per adapter in
 * FRAMEWORKS, React by default. React's app renders every block; the Svelte,
 * Vue and Angular ports' apps render the blocks they have so far (BLOCKS.md):
 * Section, Container and Grid. Each port's checks grow with its blocks.
 *
 * ── What only a build can break ─────────────────────────────────────────────
 *
 * 1. **The stylesheet.** `@ui-organized/<fw>-blocks/styles` resolves through
 *    the adapter's `exports` map to blocks-core's dist. That indirection can
 *    resolve to an empty file without an error, and an unstyled block is a
 *    stack of full-width divs that looks plausible on a wide screen.
 *
 * 2. **The container queries.** Every block lays out against its container. A
 *    minifier that rewrote or dropped `@container block-content (…)` would
 *    leave every block in its one-column layout at every width.
 *
 * 3. **The inverse rules.** `tone="inverse"` does nothing on its own: it
 *    relies on the `[data-tone="inverse"]` blocks in the tokens' stylesheet.
 *
 * So: build `examples/blocks-smoke` (React) or `examples/<fw>-blocks-smoke`
 * (Angular's with `ng build`), read the emitted CSS and JS, then execute the
 * bundle in jsdom and check what it rendered.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

/**
 * `budgetKb` is the gzip size of all emitted JS, framework runtime included,
 * measured plus about 15%: the tripwire that says the whole component library
 * came along with the few components the app uses. React's was re-measured at
 * 72 KB when Pricing brought the first zag machine (its period switch) and an
 * icon set, so its budget went from 65 to 83; at 97 KB when HeaderNav brought
 * three more (the NavigationMenu, the Sheet's dialog with its focus trap, and
 * the sheet's Accordion), so it went to 112; at 102 KB when LogoCloud
 * brought Marquee's, so it went to 117; and at 111 KB when Testimonials
 * brought Carousel's, so it went to 128; and at 137 KB when Wave 1's seven
 * (FeatureTabs through Integrations) brought Tabs, Tooltip and Timer's
 * machines with Avatar and SearchInput, so it went to 158; and at 163 KB when
 * Wave 2's six (Contact through Reviews) brought Steps, Switch, Select and
 * RatingGroup's machines with the Field controls, so it went to 188; and at
 * 172 KB when Wave 3's nine (CollectionHeader through PageLoader) brought Tabs'
 * filters, Breadcrumb and Progress, so it went to 198; and at 199 KB when
 * Wave 4's six (ProductCard through Checkout) brought NumberField, Range,
 * Checkbox, RadioGroup and RadioCardGroup's machines, so it went to 229; and
 * at 212 KB when Wave 5's seven (AuthForm through ServiceStatus) brought
 * PasswordInput, PinInput, Meter and AlertDialog, so it went to 244; and at
 * 239 KB when Wave 6's seven (ActivityFeed through OnboardingChecklist)
 * brought the chat family (MessageScroller, Message, Bubble, Marker and
 * PromptInput), Menu's and Collapsible's machines and AvatarGroup, so it went
 * to 275.
 *
 * The ports' were first measured with Section, Container and Grid, which use
 * none of the library's components: Svelte 18, Vue 26 and Angular 37 KB. The
 * next seven blocks (P1: SplitSection through Footer) brought the library's
 * Button, Card, FeaturedIcon, Icon, Stat and Tag. Measured with them after
 * utils' palette was marked pure (it had shipped every hex and its OKLCH maths
 * to any app that drew an icon, which took React from 115 to 109 KB): Svelte
 * 29, Vue 35 and Angular 64 KB, so their budgets are 33, 40 and 74 KB.
 * Angular's runtime and its icon code (core, then utils' stroke maths) are most
 * of its lead. The last six (P2: Pricing through HeaderNav) brought the six zag
 * machines React's budget grew for (segment group, accordion, navigation menu,
 * dialog, marquee and carousel), and Vue's and Angular's apps now register an
 * icon set as React's does: Svelte 91, Vue 98 and Angular 111 KB, so their
 * budgets are 105, 113 and 128 KB. Wave 1's seven brought Tabs, Tooltip and
 * Timer's machines with Avatar and SearchInput, as they did to React: Svelte
 * 124, Vue 128 and Angular 128 KB, so their budgets are 143, 147 and 147 KB.
 * Wave 4's six (ProductCard through Checkout) brought NumberField, Range,
 * Checkbox, RadioGroup and RadioCardGroup, as they did to React: Svelte 206,
 * Vue 200 and Angular 190 KB, so their budgets are 237, 230 and 219 KB.
 * A block that brings a zag machine re-measures here and says why.
 *
 * `markup` is the set of rendering checks for that app, below.
 */
const FRAMEWORKS = {
  react: {
    example: "blocks-smoke",
    pkg: "packages/react-blocks",
    adapterDist: "dist/index.mjs",
    budgetKb: 275,
    markup: reactMarkup,
  },
  svelte: {
    example: "svelte-blocks-smoke",
    pkg: "packages/svelte-blocks",
    adapterDist: "dist/index.js",
    budgetKb: 299,
    markup: portMarkup,
  },
  vue: {
    example: "vue-blocks-smoke",
    pkg: "packages/vue-blocks",
    adapterDist: "dist/index.js",
    budgetKb: 284,
    markup: portMarkup,
  },
  angular: {
    example: "angular-blocks-smoke",
    pkg: "packages/angular-blocks",
    adapterDist: "dist/fesm2022/ui-organized-angular-blocks.mjs",
    // `ng build` (the application builder) writes the browser bundle under
    // <outputPath>/browser and keeps its JS and CSS beside index.html.
    dist: "dist/angular-blocks-smoke/browser",
    assets: ".",
    budgetKb: 280,
    markup: portMarkup,
  },
};

const framework = process.argv[2] ?? "react";
const config = FRAMEWORKS[framework];
if (!config) {
  process.stderr.write(
    `\n✗ Usage: node scripts/smoke-blocks.mjs [${Object.keys(FRAMEWORKS).join("|")}]\n\n`,
  );
  process.exit(1);
}
const exampleDir = join(repoRoot, "examples", config.example);
const distDir = join(exampleDir, config.dist ?? "dist");
const assetsDir = join(distDir, config.assets ?? "assets");

let failures = 0;
const check = (name, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}\n`);
  if (!ok) failures++;
};

process.stdout.write(`\nBuilding examples/${config.example} and everything it depends on…\n`);
try {
  execFileSync("pnpm", ["--filter", `@ui-organized/example-${config.example}...`, "build"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
} catch (error) {
  process.stderr.write(
    `\n✗ Could not build the example app or its dependencies.\n\n${error.stderr || error.stdout || error.message}\n`,
  );
  process.exit(1);
}

check("the adapter built", existsSync(join(repoRoot, config.pkg, config.adapterDist)));
check("the example app builds", existsSync(join(distDir, "index.html")));

// ── The stylesheet ───────────────────────────────────────────────────────────
const files = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const css = files
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(join(assetsDir, f), "utf8"))
  .join("\n");
check(
  "the blocks' own rules are in the stylesheet",
  [
    ".block-section",
    ".block-container",
    ".block-grid",
    ".block-split__layout",
    ".block-hero__title",
    ".block-feature__card",
    ".block-metrics__list",
    ".block-cta__panel",
    ".block-faq__layout",
    ".block-logo-cloud__layout",
    ".block-testimonials__layout",
    ".block-comparison__table",
    ".block-prose--lg",
    ".block-pricing__card",
    ".block-footer__columns",
    ".block-header-nav__toggle",
  ].every((rule) => css.includes(rule)),
);
check(
  "and they lay out against their containers",
  /container:\s*block-content\s*\/\s*inline-size/.test(css) &&
    /@container block-content\s*\(min-width:\s*45rem\)/.test(css),
  "the named size containers and their queries survived minification",
);
check(
  'the tokens carry the inverse rules tone="inverse" relies on',
  /\[data-tone=(?:"inverse"|inverse)\]/.test(css),
);

// ── The bundle ───────────────────────────────────────────────────────────────
const jsFiles = files.filter((f) => f.endsWith(".js"));
const js = jsFiles.map((f) => readFileSync(join(assetsDir, f), "utf8"));
// Class names of components the app never renders. Present, they mean the
// component library arrived whole rather than tree-shaken.
// The library Calendar's `calendar__`, not EventCalendar's `block-event-calendar__`.
const MARKERS = [/color-picker__/, /data-table/, /(?<![\w-])calendar__/];
const leaked = MARKERS.filter((m) => js.some((source) => m.test(source))).map((m) => m.source);
check(
  "only the components the app uses are in the bundle",
  leaked.length === 0,
  leaked.length ? `found: ${leaked.join(", ")}` : "",
);
const gzipKb = Math.round(js.reduce((sum, source) => sum + gzipSync(source).length, 0) / 1024);
if (config.budgetKb) {
  check(
    `the bundle stays inside its budget`,
    gzipKb <= config.budgetKb,
    `${gzipKb} KB gzip of ${config.budgetKb} KB`,
  );
} else {
  process.stdout.write(`  · bundle: ${gzipKb} KB gzip (no budget set)\n`);
}

// ── The markup ───────────────────────────────────────────────────────────────
const html = readFileSync(join(distDir, "index.html"), "utf8");
const entry = /<script[^>]+src="([^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
  process.stderr.write("\n✗ No module script found in the built index.html.\n\n");
  process.exit(1);
}
// Resolved from the calling package, as smoke-charts does: jsdom is the
// adapter's dependency, not the repo root's.
const require = createRequire(join(process.cwd(), "package.json"));
const { JSDOM } = await import(pathToFileURL(require.resolve("jsdom")).href);

const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""), {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
// Pricing's period switch is a zag segment group, which finds its inputs by
// escaped id and measures its indicator. Browsers have both; jsdom neither.
dom.window.CSS ??= { escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`) };
dom.window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
// Testimonials' carousel is a zag carousel, which watches its slides scroll
// into view and scrolls its track to the first page as it mounts.
dom.window.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};
dom.window.Element.prototype.scrollTo ??= function scrollTo() {};
const defineGlobal = (key, value) =>
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
defineGlobal("window", dom.window);
defineGlobal("document", dom.window.document);
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in globalThis) continue;
  const value = dom.window[key];
  if (typeof value === "function" || (value && typeof value === "object")) defineGlobal(key, value);
}
defineGlobal("navigator", dom.window.navigator);
defineGlobal("requestAnimationFrame", (cb) => setTimeout(() => cb(Date.now()), 0));
defineGlobal("cancelAnimationFrame", clearTimeout);

const noise = [];
const realWarn = console.warn;
const realError = console.error;
console.warn = (...args) => noise.push(args.join(" "));
console.error = (...args) => noise.push(args.join(" "));
try {
  await import(pathToFileURL(join(distDir, entry.replace(/^\//, ""))).href);
  const doc = dom.window.document;
  // React and Vue render as the module runs, Svelte a microtask later, and
  // Angular once its bootstrap promise settles. Give each a moment, and wait
  // for the first section for as long as a slow runner needs.
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  await sleep(100);
  const rendered = () => !!doc.querySelector(".block-section");
  for (const deadline = Date.now() + 5_000; !rendered() && Date.now() < deadline; ) await sleep(50);
  config.markup(doc);
} catch (error) {
  console.warn = realWarn;
  console.error = realError;
  process.stderr.write(`\n✗ The built bundle threw when executed.\n\n${error.stack}\n`);
  process.exit(1);
} finally {
  console.warn = realWarn;
  console.error = realError;
}
if (noise.length) {
  process.stdout.write(`\n  Console output while rendering:\n`);
  for (const line of noise) process.stdout.write(`    ${line.split("\n")[0]}\n`);
}
check("the console stayed quiet", noise.length === 0);

process.stdout.write(
  failures === 0
    ? `\n✓ ${framework} blocks smoke passed\n\n`
    : `\n✗ ${framework} blocks smoke failed — ${failures} check(s)\n\n`,
);
process.exit(failures === 0 ? 0 : 1);

// ── What each app must render ────────────────────────────────────────────────

/**
 * React's app renders every block, so it checks each one's landmarks, names
 * and order: what a minified production build of the library could get wrong.
 */
function reactMarkup(doc) {
  const sections = [...doc.querySelectorAll("section.block-section")];
  check("every Section renders as a section", sections.length === 39, `${sections.length} of 39`);
  check(
    "each around a centred inner column",
    sections.every((s) => s.firstElementChild?.matches(".block-container.block-section__inner")),
  );
  check(
    "the inverse one carries the tokens' attribute, and only it",
    sections[5]?.getAttribute("data-tone") === "inverse" &&
      sections.filter((s) => s.hasAttribute("data-tone")).length === 1,
  );
  const grid = doc.querySelector(
    "ul.block-grid.block-grid--cols-3:not(.block-feature-grid__list):not(.block-metrics__list)",
  );
  check("the Grid renders as the list it was given", grid?.querySelectorAll("li").length === 3);
  check(
    "a Container takes its render element",
    doc.querySelector("aside.block-container.block-container--sm")?.textContent === "Aside",
  );
  check(
    "the library's components render inside",
    doc.querySelectorAll(".section-header").length === 35 && !!doc.querySelector("button.btn"),
    `${doc.querySelectorAll(".section-header").length} section headers of 35`,
  );
  const hero = doc.querySelector("section.block-hero.block-hero--center");
  const h1 = doc.querySelectorAll("h1");
  check(
    "a Hero's title is the page's one h1, and names its section",
    h1.length === 1 &&
      h1[0].closest("section") === hero &&
      hero?.getAttribute("aria-labelledby") === h1[0].id &&
      h1[0].textContent === "Ship the page",
  );
  check(
    "with its media after its text",
    [...(hero?.querySelector(".block-hero__layout")?.children ?? [])]
      .map((c) => c.className)
      .join() === "block-hero__body,block-hero__media",
  );
  const logos = doc.querySelector(
    "section.block-logo-cloud.block-logo-cloud--marquee.block-logo-cloud--align-start",
  );
  const marks = [
    ...(logos?.querySelectorAll(".block-logo-cloud__marquee [role='img']") ?? []),
  ].filter((mark) => !mark.closest("[aria-hidden='true']"));
  check(
    "a LogoCloud scrolls its logos through a Marquee, each a named picture, none a link",
    marks.map((mark) => mark.getAttribute("aria-label")).join() ===
      "Ottermill,Quillworks,Tidewell" && !logos.querySelector("a"),
  );
  check(
    "and its title names the section",
    !!logos &&
      doc.getElementById(logos.getAttribute("aria-labelledby") ?? "")?.textContent === "Used by",
  );
  const features = doc.querySelector("section.block-feature-grid.block-feature-grid--cards");
  check(
    "a FeatureGrid lists its features as cards, titled a level under its heading",
    features?.querySelectorAll("ul.block-feature-grid__list > li > .card.block-feature__card")
      .length === 2 && features.querySelectorAll("ul h3").length === 2,
  );
  check(
    "with each action a real link",
    features?.querySelector(".block-feature__action a[data-block-link]")?.getAttribute("href") ===
      "/how",
  );
  const metrics = doc.querySelector("section.block-metrics.block-metrics--cards");
  check(
    "a Metrics block lists its numbers as Stats in cards, a column each",
    metrics?.querySelectorAll(
      "ul.block-grid--cols-3.block-metrics__list > li.block-metrics__item > .stat.card",
    ).length === 3,
  );
  check(
    "with a delta's direction written out",
    metrics?.querySelector(".stat__delta")?.textContent === "Increase, +18%",
  );
  const cta = doc.querySelector("section.block-cta.block-cta--card.block-cta--align-start");
  const ctaLayout = cta?.querySelector(
    ".block-section__inner > .block-cta__panel > .block-cta__layout",
  );
  check(
    "a CallToAction sets its heading before its actions, in a panel",
    ctaLayout?.firstElementChild?.matches(".section-header") === true &&
      ctaLayout?.lastElementChild?.matches(".block-cta__aside") === true &&
      ctaLayout.querySelector(".block-cta__actions > button.btn")?.textContent ===
        "Create an account",
  );
  check(
    "and its title names the section",
    !!cta &&
      doc.getElementById(cta.getAttribute("aria-labelledby") ?? "")?.textContent === "Start today",
  );
  const faq = doc.querySelector("section.block-faq.block-faq--split");
  const questions = [...(faq?.querySelectorAll(".block-faq__list h3 > button") ?? [])];
  check(
    "an FAQ asks each question as a heading holding its button, the first open",
    questions.map((q) => q.textContent).join("|") === "Is there a trial?|Can I cancel?" &&
      questions.map((q) => q.getAttribute("aria-expanded")).join() === "true,false",
  );
  check(
    "and its title names the section",
    !!faq &&
      doc.getElementById(faq.getAttribute("aria-labelledby") ?? "")?.textContent === "Questions",
  );
  const reviews = doc.querySelector("section.block-testimonials.block-testimonials--carousel");
  const quotes = [...(reviews?.querySelectorAll("figure.block-testimonial") ?? [])];
  check(
    "a Testimonials carousel sets its quotes two to a slide, each a figure captioned by its author",
    [...(reviews?.querySelectorAll(".block-testimonials__slide--2") ?? [])]
      .map((slide) => slide.querySelectorAll(".block-testimonials__card").length)
      .join() === "2,1" &&
      quotes.length === 3 &&
      quotes.every(
        (f) =>
          f.querySelector(":scope > blockquote") &&
          f.querySelector(":scope > figcaption .avatar-label"),
      ),
  );
  check(
    "with each rating in words and its stars hidden",
    quotes.map((f) => f.querySelector(".block-testimonial__sr")?.textContent).join("|") ===
      "Rated 5 out of 5|Rated 4 out of 5|Rated 5 out of 5" &&
      quotes.every(
        (f) => f.querySelector(".block-testimonial__stars")?.getAttribute("aria-hidden") === "true",
      ),
  );
  check(
    "and its title names the section, its label the carousel",
    doc.getElementById(reviews?.getAttribute("aria-labelledby") ?? "")?.textContent ===
      "What teams say" &&
      reviews
        .querySelector(".carousel.block-testimonials__carousel")
        ?.getAttribute("aria-label") === "Customer reviews",
  );
  const compare = doc.querySelector("section.block-comparison.block-comparison--align-center");
  const scroller = compare?.querySelector(".block-comparison__scroller");
  const table = scroller?.querySelector("table.block-comparison__table");
  check(
    "a ComparisonTable is a table, its plans heading the columns and its features the rows",
    [...(table?.querySelectorAll('thead th[scope="col"]') ?? [])]
      .map((th) => th.textContent)
      .join() === "Free,Pro" &&
      [...(table?.querySelectorAll('tbody th[scope="row"]') ?? [])]
        .map((th) => th.textContent)
        .join() === "Projects,Exports" &&
      table?.querySelector(".block-comparison__action a[data-block-link]")?.getAttribute("href") ===
        "/signup?plan=pro",
  );
  check(
    "with its checks and dashes in words, the marks hidden",
    [...(table?.querySelectorAll("tbody tr:last-child td") ?? [])]
      .map((td) => td.querySelector(".block-comparison__sr")?.textContent)
      .join("|") === "Not included|Included" &&
      [...(table?.querySelectorAll(".block-comparison__mark") ?? [])].every(
        (m) => m.getAttribute("aria-hidden") === "true",
      ),
  );
  check(
    "and it scrolls in a focusable group its caption names",
    scroller?.getAttribute("role") === "group" &&
      scroller.getAttribute("tabindex") === "0" &&
      doc.getElementById(scroller.getAttribute("aria-labelledby") ?? "")?.tagName === "CAPTION" &&
      table?.caption?.textContent === "Compare plans",
  );
  const prose = doc.querySelector("section.block-section article.block-prose.block-prose--lg");
  check(
    "a Prose renders as the article it was given, its rich text as written",
    [...(prose?.children ?? [])].map((c) => c.tagName).join() === "H2,P,UL" &&
      prose?.querySelector("p > a")?.getAttribute("href") === "/guide" &&
      prose?.querySelectorAll("li").length === 2,
  );
  const split = doc.querySelector("section.block-split.block-split--media-start");
  const layout = split?.querySelector(".block-split__layout");
  check(
    "a SplitSection keeps its text first in the document, its media after",
    [...(layout?.children ?? [])].map((c) => c.className).join() ===
      "block-split__body,block-split__media",
  );
  check(
    "and is named by its title",
    doc.getElementById(split?.getAttribute("aria-labelledby") ?? "")?.textContent ===
      "See every order",
  );
  const pricing = doc.querySelector("section.block-pricing.block-pricing--align-center");
  const tiers = [...(pricing?.querySelectorAll("ul.block-pricing__tiers > li") ?? [])];
  check(
    "a Pricing block lists its plans as cards, the highlighted one raised",
    tiers.length === 2 &&
      tiers.every((li) => li.querySelector(":scope > .card.block-pricing__card h3")) &&
      tiers[1].matches(".block-pricing__tier--highlighted") &&
      !!tiers[1].querySelector(".card--elevated"),
  );
  check(
    "with a period switch, and each plan's price for the first period",
    pricing?.querySelector("[role='radiogroup']")?.getAttribute("aria-label") ===
      "Billing period" &&
      tiers.map((li) => li.querySelector(".block-pricing__amount")?.textContent).join() ===
        "$0,$10",
  );
  check(
    "and each button a real link",
    tiers
      .map((li) =>
        li.querySelector(".block-pricing__action a[data-block-link]")?.getAttribute("href"),
      )
      .join() === "/signup,/signup?plan=pro",
  );
  const header = doc.querySelector(
    "header.block-section.block-header-nav.block-header-nav--collapse-md",
  );
  const headerNav = header?.querySelector("nav");
  check(
    "a HeaderNav is the page's header, before main, its links in a nav named Main",
    header?.parentElement?.id === "root" &&
      header.nextElementSibling?.tagName === "MAIN" &&
      headerNav?.getAttribute("aria-label") === "Main" &&
      headerNav.querySelector("button.navigation-menu__trigger")?.textContent === "Product" &&
      headerNav.querySelector("a[data-block-link][aria-current='page']")?.getAttribute("href") ===
        "/pricing",
  );
  check(
    "with a named menu button for the sheet, which starts shut",
    header?.querySelector(".block-header-nav__toggle button")?.getAttribute("aria-label") ===
      "Open navigation" && !doc.querySelector("[role='dialog'][data-state='open']"),
  );
  const banner = doc.querySelector(".block-banner.block-banner--card[role='region']");
  check(
    "a Banner is a region named for what it is, with its title, its link and a named dismiss button",
    banner?.getAttribute("aria-label") === "Announcement" &&
      banner.querySelector("h2.block-banner__title")?.textContent === "Winter sale" &&
      banner.querySelector("a[data-block-link]")?.getAttribute("href") === "/pricing" &&
      banner.querySelector("button[aria-label='Dismiss']") !== null,
  );
  const featureTabs = doc.querySelector("section.block-feature-tabs");
  check(
    "a FeatureTabs is a tab list, the first tab chosen and its panel one heading below the title",
    [...(featureTabs?.querySelectorAll("[role='tab']") ?? [])]
      .map((t) => `${t.textContent}:${t.getAttribute("aria-selected")}`)
      .join() === "Tokens:true,Themes:false" &&
      featureTabs.querySelector("[role='tabpanel']:not([hidden]) h3")?.textContent ===
        "Every value has a name",
  );
  const integrations = doc.querySelector("section.block-integrations");
  check(
    "an Integrations lists every tool under a named filter and search, with a status region",
    integrations?.querySelectorAll("li.block-integration").length === 2 &&
      integrations.querySelector("[role='radiogroup'][aria-label='Category']") !== null &&
      integrations.querySelector("input[aria-label='Search']") !== null &&
      integrations.querySelector("p.block-integrations__status[role='status']") !== null &&
      integrations.querySelector("a.block-integration__tile")?.getAttribute("href") ===
        "/integrations/github",
  );
  const team = doc.querySelector("section.block-team");
  check(
    "a Team lists its members by name, each avatar hidden from assistive tech",
    [...(team?.querySelectorAll("li.block-team__item .block-team__name") ?? [])]
      .map((n) => n.textContent)
      .join() === "Vinny Rossi,Silvio Dante" &&
      [...team.querySelectorAll(".block-team__avatar")].every(
        (a) => a.getAttribute("aria-hidden") === "true",
      ),
  );
  const timeline = doc.querySelector("section.block-timeline");
  check(
    "a Timeline is an ordered list, each entry a machine-readable date over its heading",
    [...(timeline?.querySelectorAll("ol.block-timeline__list > li") ?? [])]
      .map(
        (li) =>
          `${li.querySelector("time")?.getAttribute("datetime")}:${li.querySelector("h3")?.textContent}`,
      )
      .join() === "2024:First release,2026:Four frameworks",
  );
  const gallery = doc.querySelector("section.block-gallery");
  check(
    "a Gallery is a list of figures, each image a button that opens the viewer, which starts shut",
    gallery?.querySelectorAll("ul.block-gallery__list > li figure.block-gallery__figure").length ===
      2 &&
      [...gallery.querySelectorAll("button.block-gallery__open")]
        .map((b) => `${b.getAttribute("aria-haspopup")}:${b.querySelector("img")?.alt}`)
        .join() === "dialog:A dashboard,dialog:A storefront" &&
      gallery.querySelector("figcaption")?.textContent === "Dashboard" &&
      !doc.querySelector(".block-gallery__lightbox"),
  );
  const awards = doc.querySelector("section.block-awards");
  check(
    "an Awards lists each award with its issuer and year, a linked one through its title",
    [...(awards?.querySelectorAll("ul.block-awards__list > li") ?? [])]
      .map(
        (li) =>
          `${li.querySelector(".block-awards__title")?.textContent}|${li.querySelector(".block-awards__issuer")?.textContent}|${li.querySelector(".block-awards__year")?.textContent}`,
      )
      .join() === "Best design system|Pixel Awards|2026,Top library|DevWeekly|2025" &&
      awards.querySelector("li.block-awards__item--linked a")?.getAttribute("href") === "/press",
  );
  const contact = doc.querySelector("section.block-contact.block-contact--split");
  const contactForm = contact?.querySelector("form.block-contact__form");
  check(
    "a Contact is a form that validates itself, with a named topic group and a labelled control per field",
    contactForm?.hasAttribute("novalidate") &&
      contactForm.querySelector("[role='radiogroup'][aria-label='What is this about?']") !== null &&
      ["name", "email", "message"].every((name) => {
        const control = contactForm.querySelector(`[name='${name}']`);
        return control?.id && contactForm.querySelector(`label[for='${control.id}']`);
      }) &&
      contactForm.querySelector("textarea[name='message']") !== null &&
      contactForm.querySelector("button[type='submit']")?.textContent === "Send message",
  );
  const trap = contactForm?.querySelector("input[name='company']");
  check(
    "with its honeypot out of sight and out of the tab order, and its methods as links",
    trap?.getAttribute("tabindex") === "-1" &&
      trap.closest("[aria-hidden='true']") !== null &&
      contact
        .querySelector("ul.block-contact__methods a[data-block-link]")
        ?.getAttribute("href") === "mailto:hello@example.com",
  );
  const locations = doc.querySelector("section.block-locations");
  check(
    "a Locations lists each place with its address, the chosen one pressed, beside a named map",
    [...(locations?.querySelectorAll("ul.block-locations__list > li") ?? [])]
      .map(
        (li) =>
          `${li.querySelector("button")?.textContent}:${li.querySelector("button")?.getAttribute("aria-pressed")}:${li.querySelectorAll("address .block-location__line").length}`,
      )
      .join() === "Lisbon:true:2,Oslo:false:2" &&
      locations.querySelector(".block-locations__map[role='group']")?.getAttribute("aria-label") ===
        "Map" &&
      locations.querySelector("a[href='tel:+351210000000']") !== null,
  );
  const wizard = doc.querySelector("section.block-wizard");
  check(
    "a Wizard shows its first step in a form, with no way back and a status region that starts empty",
    wizard?.querySelector("form.block-wizard__form")?.hasAttribute("novalidate") &&
      wizard.querySelector(".block-wizard__content")?.textContent === "Your details." &&
      [...wizard.querySelectorAll(".block-wizard__buttons button")]
        .map((b) => b.textContent)
        .join() === "Continue" &&
      wizard.querySelector("p.block-wizard__status[role='status']")?.textContent === "" &&
      wizard.querySelectorAll(".steps__trigger").length === 3,
  );
  const reviewsBlock = doc.querySelector("section.block-reviews");
  check(
    "a Reviews says its average once in words, and lists a distribution row per score",
    reviewsBlock?.querySelector(".block-reviews__average")?.textContent === "4.5" &&
      reviewsBlock.querySelector(".block-reviews__average").getAttribute("aria-hidden") ===
        "true" &&
      reviewsBlock.querySelectorAll("ul.block-reviews__distribution > li").length === 5 &&
      reviewsBlock.querySelector(".block-reviews__count")?.textContent === "Based on 4 reviews",
  );
  check(
    "with each review an article under a dated heading, its stars a picture",
    [...(reviewsBlock?.querySelectorAll("ul.block-reviews__list > li > article") ?? [])].length ===
      2 &&
      reviewsBlock.querySelector("article time")?.getAttribute("datetime") === "2026-03-03" &&
      [...reviewsBlock.querySelectorAll(".block-reviews__stars")].every(
        (s) => s.getAttribute("aria-hidden") === "true" && s.hasAttribute("inert"),
      ),
  );
  const statusPage = doc.querySelector("section.block-status-page.block-status-page--success");
  check(
    "a StatusPage announces a success politely, its code hidden and its first action primary",
    statusPage?.getAttribute("role") === "status" &&
      statusPage.querySelector(".block-status-page__code")?.getAttribute("aria-hidden") ===
        "true" &&
      [...statusPage.querySelectorAll(".block-status-page__actions a")]
        .map((a) => `${a.getAttribute("href")}:${a.classList.contains("btn--primary")}`)
        .join() === "/app:true,/guide:false",
  );
  const consent = doc.querySelector(".block-cookie-consent--banner[role='region']");
  const consentButtons = [...(consent?.querySelectorAll("button") ?? [])];
  check(
    "a CookieConsent is a named region that offers reject and accept with equal weight",
    consent?.getAttribute("aria-label") === "Cookie consent" &&
      consentButtons
        .map((b) => b.textContent)
        .sort()
        .join() === "Accept all,Customize,Reject all" &&
      consent.querySelectorAll(".block-cookie-consent__choices .btn--primary").length === 2 &&
      consent.querySelector(".block-cookie-consent__message a")?.getAttribute("href") ===
        "/cookies" &&
      !doc.querySelector("[role='dialog'][data-state='open']"),
  );
  const collection = doc.querySelector("section.block-collection-header");
  check(
    "a CollectionHeader names its filter, starts on all, and labels its search",
    collection?.querySelector("[role='group'][aria-label='Category']") !== null &&
      [...collection.querySelectorAll("[role='tab']")]
        .map((t) => `${t.textContent}:${t.getAttribute("aria-selected")}`)
        .join() === "All:true,Guides:false,News:false" &&
      collection.querySelector("input[aria-label='Search']") !== null,
  );
  const posts = doc.querySelector("section.block-blog-posts");
  check(
    "a BlogPosts draws each post as an article in a list, the first one featured, dated for machines",
    posts?.querySelectorAll("ul > li > article.block-entry").length === 2 &&
      posts.querySelector("li.block-blog-posts__item--featured a")?.getAttribute("href") ===
        "/blog/basil" &&
      posts.querySelector("time")?.getAttribute("datetime") === "2026-03-03" &&
      posts.querySelector("img")?.getAttribute("loading") === "lazy",
  );
  const detail = doc.querySelector("section.block-detail-header.block-detail-header--stacked");
  check(
    "a DetailHeader has a named trail that ends on the current page, a byline and its facts",
    detail?.querySelector("nav[aria-label='Breadcrumb'] [aria-current='page']")?.textContent ===
      "Growing basil indoors" &&
      detail.querySelector("nav a")?.getAttribute("href") === "/blog" &&
      detail.querySelector("time")?.getAttribute("datetime") === "2026-03-03" &&
      detail.querySelector("dl.block-detail-header__meta dt")?.textContent === "Level",
  );
  const portfolio = doc.querySelector("section.block-portfolio");
  check(
    "a Portfolio shows every project under all, with a status region that starts empty",
    portfolio?.querySelectorAll("article.block-entry").length === 2 &&
      portfolio.querySelector("[role='status']")?.textContent === "" &&
      portfolio.querySelector("article a")?.getAttribute("href") === "/work/ottermill",
  );
  const careers = doc.querySelector("section.block-careers");
  check(
    "a Careers groups its openings by department, each count said in words",
    [...(careers?.querySelectorAll(".block-careers__group") ?? [])].length === 2 &&
      careers.textContent.includes("Openings: 1") &&
      careers.querySelector("a[href='/jobs/fe']") !== null &&
      careers.querySelector("[role='status']")?.textContent === "",
  );
  const events = doc.querySelector("section.block-events");
  check(
    "an Events hides its date block and says the whole date in a time element",
    events?.querySelector(".block-event__date")?.getAttribute("aria-hidden") === "true" &&
      events.querySelector("time")?.getAttribute("datetime") === "2026-03-14T18:00" &&
      events.querySelector("time").textContent === "14 March 2026, 18:00" &&
      events.querySelector("a.btn[href='/events/spring/register']") !== null,
  );
  const changelog = doc.querySelector("section.block-changelog");
  check(
    "a Changelog anchors each release by its version and groups its changes in the vocabulary's order",
    [...(changelog?.querySelectorAll("ol > li > article") ?? [])].map((a) => a.id).join() ===
      "6.4.0,6.3.0" &&
      changelog.querySelector("article a[href='#6.4.0']") !== null &&
      [...changelog.querySelectorAll("article[id='6.4.0'] .tag")]
        .map((t) => t.textContent)
        .join() === "Latest,Added,Fixed" &&
      changelog.querySelector("a[aria-label='View change: A feature.']") !== null,
  );
  const linkPage = doc.querySelector(".block-link-page");
  check(
    "a LinkPage stacks its links in a named nav, the featured one primary, and names each social link",
    [...(linkPage?.querySelectorAll("nav[aria-label='Links'] a") ?? [])]
      .map((a) => `${a.getAttribute("href")}:${a.classList.contains("btn--primary")}`)
      .join() === "/newsletter:true,/shop:false" &&
      linkPage.querySelector("ul[aria-label='Social profiles'] a")?.getAttribute("aria-label") ===
        "Mastodon",
  );
  const loader = doc.querySelector(".block-page-loader");
  check(
    "a PageLoader marks its content busy and inert under a named status",
    loader?.querySelector(".block-page-loader__content")?.getAttribute("aria-busy") === "true" &&
      loader.querySelector(".block-page-loader__content").hasAttribute("inert") &&
      loader.querySelector("[role='status']")?.getAttribute("aria-label") === "Loading posts",
  );
  const card = doc.querySelector(".block-product-card");
  check(
    "a ProductCard says its price in words once, the old price struck through, and its rating beside a picture",
    card
      ?.querySelector(".block-product__price s.block-product__compare")
      ?.textContent.includes("£150") &&
      card.querySelector(".block-product__amount")?.textContent.includes("£120") &&
      card.querySelector(".block-product__stars")?.getAttribute("aria-hidden") === "true" &&
      card.querySelector(".block-product__stars").hasAttribute("inert") &&
      card.querySelector(".block-product__rating .block-product__sr")?.textContent ===
        "4.5 out of 5 stars",
    card?.querySelector(".block-product__price")?.outerHTML,
  );
  const productGrid = doc.querySelector(".block-product-grid");
  const gridCount = productGrid?.querySelector(".block-product-grid__count");
  check(
    "a ProductGrid lists its products, its count plain text, and a sold-out one's button disabled",
    productGrid?.querySelectorAll(".block-product-card").length === 2 &&
      gridCount?.textContent === "Products: 2" &&
      !gridCount.hasAttribute("role") &&
      [...productGrid.querySelectorAll(".block-product-card button.btn")]
        .map((b) => `${b.textContent}:${b.disabled}`)
        .join() === "Add to cart:false,Sold out:true",
    [...(productGrid?.querySelectorAll(".block-product-card button.btn") ?? [])]
      .map((b) => `${b.textContent}:${b.disabled}`)
      .join(),
  );
  const productHeader = doc.querySelector(".block-product-header");
  check(
    "a ProductHeader's buy box is a form with its options, a quantity and one submit",
    productHeader
      ?.querySelector("form button[type='submit']")
      ?.textContent.includes("Add to cart") &&
      productHeader.querySelector("form [data-scope='segment-group'], form .segmented") !== null &&
      productHeader.querySelector("form [data-scope='number-input'] input") !== null &&
      productHeader.querySelector(".block-product__price--lg") !== null,
  );
  const filters = doc.querySelector(".block-category-filters");
  check(
    "CategoryFilters names its panel by its title, checks what the value says and lists it as a chip",
    filters?.querySelector("[aria-labelledby] h2, h2[id]")?.textContent === "Filters" &&
      filters.querySelectorAll(
        "input[type='checkbox']:checked, [data-scope='checkbox'][data-state='checked'] input",
      ).length >= 1 &&
      [...filters.querySelectorAll("button[aria-label]")].some(
        (b) => b.getAttribute("aria-label") === "Remove filter: Pods",
      ) &&
      filters.querySelectorAll("[role='slider'], input[type='range']").length >= 2,
    [...(filters?.querySelectorAll("button[aria-label]") ?? [])]
      .map((b) => b.getAttribute("aria-label"))
      .join(),
  );
  const cart = doc.querySelector(".block-cart");
  check(
    "a Cart page names each line's quantity and remove button, keeps a status line, and links to checkout",
    cart?.querySelector("button[aria-label='Remove Pod One']") !== null &&
      cart.querySelector("p[role='status']") !== null &&
      cart.querySelector("a[href='/checkout']")?.textContent.includes("Check out") &&
      cart.textContent.includes("Quantity: Pod One"),
    [...(cart?.querySelectorAll("button[aria-label]") ?? [])]
      .map((b) => b.getAttribute("aria-label"))
      .join(),
  );
  const checkout = doc.querySelector(".block-checkout");
  const checkoutForm = checkout?.querySelector("form");
  check(
    "a Checkout's summary comes before its form, each section a fieldset, the choice's price in its label, payment a slot",
    !!checkoutForm &&
      !!(
        checkout.querySelector(".block-checkout__summary").compareDocumentPosition(checkoutForm) & 4
      ) &&
      checkoutForm.querySelectorAll("fieldset").length >= 2 &&
      checkoutForm.textContent.includes("Standard, £5") &&
      checkoutForm.textContent.includes("Payment element") &&
      checkoutForm.querySelector("input[autocomplete^='cc-']") === null &&
      checkoutForm.querySelector("button[type='submit']")?.textContent.includes("Pay now"),
    `${checkoutForm?.querySelectorAll("fieldset").length} fieldsets`,
  );
  const auth = doc.querySelector(".block-auth-form");
  check(
    "an AuthForm's sign-in form asks for an email and a current password, with its link and one submit",
    auth?.querySelector("form input[type='email']") !== null &&
      auth.querySelector("form input[autocomplete='current-password']") !== null &&
      auth.querySelector("form a[href='/forgot']")?.textContent === "Forgot password?" &&
      auth.querySelector("form button[type='submit']")?.textContent.includes("Sign in"),
    [...(auth?.querySelectorAll("form input") ?? [])]
      .map((i) => `${i.type}:${i.autocomplete}`)
      .join(),
  );
  const settings = doc.querySelector(".block-settings-section");
  check(
    "a SettingsSection keeps both status lines in the page and enables save when there are changes",
    settings?.tagName === "SECTION" &&
      settings.querySelector("p[role='status']") !== null &&
      settings.querySelector("p[role='alert']") !== null &&
      [...settings.querySelectorAll("button")].some(
        (b) => b.textContent.includes("Save") && !b.disabled,
      ),
  );
  const billing = doc.querySelector(".block-billing-overview");
  check(
    "a BillingOverview names each meter, says its value in words, and draws no field",
    billing?.querySelector("[role='meter']")?.getAttribute("aria-label") === "Seats" &&
      billing.textContent.includes("10 of 10 seats") &&
      billing.textContent.includes("Visa ending 4242") &&
      billing.querySelector("input") === null,
    billing?.querySelector("[role='meter']")?.outerHTML.slice(0, 200),
  );
  const profile = doc.querySelector(".block-profile-header");
  check(
    "a ProfileHeader is a header with the name as its heading, a decorative avatar and its stats in a named group",
    profile?.tagName === "HEADER" &&
      profile.querySelector("h2")?.textContent.includes("Vinny Rossi") &&
      profile.querySelector("[role='group'][aria-label='Stats'] dl a[href='/orders']") !== null,
  );
  const resource = doc.querySelector(".block-resource-page");
  check(
    "a ResourcePage names its table region by its title, lists its views as tabs and announces the selection",
    resource?.querySelector("section[aria-label='Orders'] table") !== null &&
      resource.querySelectorAll("[role='tab']").length === 2 &&
      resource.textContent.includes("Selected: 2") &&
      [...resource.querySelectorAll("button")].some((b) => b.textContent === "Clear selection"),
    resource?.querySelector("section[aria-label]")?.getAttribute("aria-label"),
  );
  const panel = doc.querySelector(".block-dashboard-panel");
  check(
    "a loading DashboardPanel marks its body busy, holds back its content and keeps its range control",
    panel?.querySelector("[aria-busy='true']") !== null &&
      !panel.textContent.includes("Chart") &&
      panel.querySelector("[aria-label='Range']") !== null &&
      panel.querySelector("h3")?.textContent.includes("Revenue"),
  );
  const status = doc.querySelector(".block-service-status");
  const ticks = [...(status?.querySelectorAll("ol button") ?? [])];
  check(
    "a ServiceStatus says each service's state in words and gives a row of ticks one tab stop",
    status?.textContent.includes("Degraded") &&
      status.textContent.includes("Operational") &&
      ticks.length === 2 &&
      ticks.filter((t) => t.tabIndex === 0).length === 1 &&
      ticks.some((t) =>
        (t.getAttribute("aria-label") ?? t.textContent).includes("14 minutes degraded"),
      ),
    ticks.map((t) => `${t.tabIndex}:${t.getAttribute("aria-label")}`).join(),
  );
  const feed = doc.querySelector("section.block-activity-feed");
  const feedTitleId = feed?.getAttribute("aria-labelledby");
  check(
    "an ActivityFeed is named by its title, groups its days as named sections and says its unread count in words",
    feedTitleId != null &&
      doc.getElementById(feedTitleId)?.textContent === "Activity" &&
      [...feed.querySelectorAll("section.block-activity-feed__group > h3")]
        .map((h) => h.textContent)
        .join() === "Today,Yesterday" &&
      feed.querySelector(".block-activity-feed__count")?.textContent.includes("Unread: 2") &&
      [...feed.querySelectorAll("button")].some((b) => b.textContent === "Mark all as read"),
    [...(feed?.querySelectorAll("h3") ?? [])].map((h) => h.textContent).join(),
  );
  check(
    "with each actor's avatar decorative, an item with a target one link, and unread in words too",
    feed?.querySelectorAll(".block-activity-feed__media [aria-hidden='true']").length === 3 &&
      feed.querySelector("a.block-activity-feed__link")?.getAttribute("href") === "/orders/1042" &&
      feed.querySelectorAll(".block-activity-feed__unread .block-activity-feed__sr").length === 2,
  );
  const thread = doc.querySelector("section.block-comment-thread");
  check(
    "a CommentThread lists its comments, names each list of replies and each delete by its author",
    thread?.querySelectorAll("ol.block-comment-thread__list > li").length === 1 &&
      thread.querySelector("ul.block-comment-thread__replies")?.getAttribute("aria-label") ===
        "Replies to Vinny Rossi" &&
      thread.querySelector(".block-comment-thread__delete")?.getAttribute("aria-label") ===
        "Delete comment by Vinny Rossi",
  );
  const commentField = thread?.querySelector("textarea");
  check(
    "with a labelled composer that can't send nothing, and its characters left empty at first",
    commentField != null &&
      thread.querySelector(`label[for='${commentField.id}']`)?.textContent === "Add a comment" &&
      thread.querySelector("button.block-comment-thread__submit")?.disabled === true &&
      thread.querySelector(".block-comment-thread__remaining[role='status']")?.textContent === "",
  );
  const chat = doc.querySelector("section.block-chat-panel.block-chat-panel--split");
  const chatLog = chat?.querySelector("[role='log']");
  check(
    "a ChatPanel opens its first conversation, names its log by the thread and starts its alert empty",
    chat?.querySelector(".block-chat-panel__conversation-button[aria-current='true']")
      ?.textContent === "Order 1042" &&
      chatLog?.closest("[role='region']")?.getAttribute("aria-label") === "Messages: Order 1042" &&
      chatLog.querySelectorAll("[data-message-id]").length === 2 &&
      chat.querySelector(".block-chat-panel__error[role='alert']")?.textContent === "",
    chatLog?.closest("[role='region']")?.getAttribute("aria-label"),
  );
  check(
    "with the unread count in words, a named composer and its suggestions in a named group",
    chat?.querySelector(".block-chat-panel__unread")?.textContent.includes("Unread: 2") &&
      chat.querySelector("textarea")?.getAttribute("placeholder") === "Write a reply" &&
      chat.querySelector("[role='group'][aria-label='Suggested replies'] button")?.textContent ===
        "Thanks!",
  );
  const board = doc.querySelector("section.block-kanban-board");
  const lanes = [...(board?.querySelectorAll("ul.block-kanban-board__columns > li") ?? [])];
  check(
    "a KanbanBoard lists its columns, each a section named by its heading and its count",
    lanes.length === 3 &&
      lanes.every((lane) => {
        const ids = lane.querySelector("section")?.getAttribute("aria-labelledby")?.split(" ");
        return ids?.length === 2 && ids.every((id) => doc.getElementById(id) !== null);
      }) &&
      lanes[1].querySelector("section")?.hasAttribute("data-over-limit") &&
      lanes[2].querySelector(".block-kanban-board__empty")?.textContent === "Nothing here yet",
    lanes.map((lane) => lane.querySelector("h3")?.textContent).join(),
  );
  check(
    "with a Move button named for each card, its cards draggable, and its live region empty at first",
    [...(board?.querySelectorAll("button.block-kanban-board__move") ?? [])]
      .map((b) => b.getAttribute("aria-label"))
      .join() ===
      "Move Write the docs,Move Fix the build,Move Ship the board,Move Review the copy" &&
      board.querySelectorAll("li[draggable='true'][data-kanban-card]").length === 4 &&
      board.querySelector(".block-kanban-board__status[role='status']")?.textContent === "",
  );
  const todo = doc.querySelector("section.block-todo-list");
  const todoTicks = [
    ...(todo?.querySelectorAll("li.block-todo-list__item input[type='checkbox']") ?? []),
  ];
  check(
    "a TodoList gives each task a checkbox, done ones checked, and counts what is left",
    todoTicks.length === 3 &&
      todoTicks.filter((t) => t.checked).length === 1 &&
      todo.querySelector(".block-todo-list__remaining")?.textContent === "Tasks left: 2" &&
      todo.querySelector("[role='radiogroup'][aria-label='Show']") !== null,
    `${todoTicks.length} checkboxes`,
  );
  check(
    "with each remove button named by its task, a field to add one, and its live region empty at first",
    todo?.querySelector(".block-todo-list__remove")?.getAttribute("aria-label") ===
      "Remove Invite the team" &&
      todo.querySelector("form input[aria-label='New task']") !== null &&
      todo.querySelector(".block-todo-list__status[role='status']")?.textContent === "",
  );
  const calendar = doc.querySelector("section.block-event-calendar.block-event-calendar--month");
  const month = calendar?.querySelector("table.block-event-calendar__month");
  check(
    "an EventCalendar's month is a table captioned by its range, with a column per weekday",
    month?.querySelector("caption")?.textContent === "March 2026" &&
      month.querySelectorAll("thead th[scope='col']").length === 7 &&
      month.querySelector("thead th .block-event-calendar__weekday-long")?.textContent === "Monday",
    month?.querySelector("caption")?.textContent,
  );
  check(
    "with each event a button named by its times, today marked, and its live region empty at first",
    [...(month?.querySelectorAll("button.block-event-calendar__event") ?? [])].some((b) =>
      b.textContent.includes("Standup, 09:00 to 09:30"),
    ) &&
      month.querySelector("td[data-today] [aria-current='date']") !== null &&
      calendar.querySelector(".block-event-calendar__status[role='status']")?.textContent === "",
  );
  const onboarding = doc.querySelector("section.block-onboarding-checklist");
  check(
    "an OnboardingChecklist shows its progress in words, says each step's state, and opens the first one left",
    onboarding
      ?.querySelector(".block-onboarding-checklist__progress")
      ?.textContent.includes("1 of 3 done") &&
      [...onboarding.querySelectorAll("ol.block-onboarding-checklist__tasks > li")]
        .map((li) => li.querySelector(".block-onboarding-checklist__state")?.textContent)
        .join() === "Completed,Not completed,Not completed" &&
      onboarding.querySelector("a[href='/invite']")?.textContent === "Invite people" &&
      onboarding.querySelector("button[aria-label='Dismiss']") !== null,
  );
  const footer = doc.querySelector("footer.block-section.block-footer.block-footer--columns");
  const footerNav = footer?.querySelector("nav");
  check(
    "a Footer is the page's footer, after main, its links in a nav named Footer",
    footer?.parentElement?.id === "root" &&
      footer.previousElementSibling?.tagName === "MAIN" &&
      footerNav?.getAttribute("aria-label") === "Footer" &&
      [...footerNav.querySelectorAll("h2")].map((h) => h.textContent).join() === "Product,Company",
  );
  check(
    "with each link a real link, and the legal links under the nav",
    [...(footerNav?.querySelectorAll("a[data-block-link]") ?? [])]
      .map((a) => a.getAttribute("href"))
      .join() === "/pricing,/about" &&
      footer
        ?.querySelector(".block-footer__bottom .block-footer__legal-links a")
        ?.getAttribute("href") === "/privacy",
  );
}

/**
 * A port's app renders the blocks it has: a Section in the inverse tone holding
 * a heading and a Grid, then a Container on its own. The same markup as React's
 * Section, Container and Grid, which the parity harness compares in full; this
 * checks that a production build of the port still renders it.
 */
function portMarkup(doc) {
  const sections = [...doc.querySelectorAll(".block-section")];
  check(
    "every Section renders, as a section by default",
    sections.length > 0 && sections.some((s) => s.tagName === "SECTION"),
    `${sections.length} rendered`,
  );
  check(
    "each around a centred inner column",
    sections.length > 0 &&
      sections.every((s) => s.firstElementChild?.matches(".block-container.block-section__inner")),
  );
  check(
    "an inverse Section carries the tokens' attribute, and no other tone does",
    sections.some((s) => s.getAttribute("data-tone") === "inverse") &&
      sections.every(
        (s) => !s.hasAttribute("data-tone") || s.getAttribute("data-tone") === "inverse",
      ),
  );
  const grid = doc.querySelector(".block-section__inner .block-grid");
  check(
    "a Grid lays out its cells inside the Section's column",
    !!grid && /\bblock-grid--cols-\d\b/.test(grid.className) && grid.childElementCount > 0,
    grid ? `${grid.childElementCount} cell(s)` : "no .block-grid",
  );
  const container = [...doc.querySelectorAll(".block-container")].find(
    (c) => !c.classList.contains("block-section__inner"),
  );
  check(
    "a Container renders on its own, with its width",
    !!container &&
      /\bblock-container--(?:sm|md|lg|full)\b/.test(container.className) &&
      !!container.textContent?.trim(),
  );
}
