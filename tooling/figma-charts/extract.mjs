#!/usr/bin/env node
/**
 * Draws every chart story from the built Storybook and writes out what a Figma
 * component needs to match it: the plot as an SVG whose layers are named by the
 * tokens they were painted with (`serializeChartSvg(..., { tokens: true })`),
 * and the frame's HTML parts (caption, legend, scale legend, Table toggle, a
 * keyboard readout) as JSON.
 *
 *   pnpm --filter @ui-organized/storybook build      # once, or reuse storybook-static
 *   node tooling/figma-charts/extract.mjs [slug ...]  # e.g. heatmap-chart map-chart
 *
 * Output goes to tooling/figma-charts/out/ (gitignored): `<slug>/<story>.svg`
 * and `<slug>.json`. build-component.js reads them into Figma.
 *
 * No server: Playwright answers the iframe's requests from storybook-static.
 * Charts draw at 560 px wide in light mode with reduced motion, the size the
 * Figma chart components have used since C1.
 *
 * Every story is drawn at each `textSize`, through the story's URL args, and
 * each size is a value of a `textSize` variant property. "md", the code's
 * default, comes first: Figma's default variant is the top-left one.
 */
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { COMPONENTS } from "./components.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const STATIC = join(ROOT, "apps/storybook/storybook-static");
const OUT = join(ROOT, "tooling/figma-charts/out");
const ORIGIN = "http://storybook.figma-charts.test";
const WIDTH = 560;
const TEXT_SIZES = ["md", "sm", "lg"];

const { chromium } = createRequire(join(ROOT, "apps/storybook/package.json"))("@playwright/test");
const requireCore = createRequire(join(ROOT, "packages/charts-core/package.json"));
const esbuild = createRequire(requireCore.resolve("tsup"))("esbuild");

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".png": "image/png",
};

const kebab = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const only = new Set(process.argv.slice(2));
const index = JSON.parse(await readFile(join(STATIC, "index.json"), "utf8"));
const serializer = (
  await esbuild.build({
    entryPoints: [join(ROOT, "packages/charts-core/src/interaction/export.ts")],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "__chartExport",
    platform: "browser",
    logLevel: "error",
  })
).outputFiles[0].text;

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1000, height: 1000 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
await context.route(`${ORIGIN}/**`, async (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  try {
    const body = await readFile(join(STATIC, path === "/" ? "index.html" : path));
    await route.fulfill({ body, contentType: TYPES[extname(path)] ?? "application/octet-stream" });
  } catch {
    await route.fulfill({ status: 404, body: "" });
  }
});
// Every chart at the components' width, however its story's card is laid out.
await context.addInitScript((width) => {
  addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = `figure.chart { width: ${width}px !important; max-width: none !important; min-width: 0 !important; flex: none !important; }`;
    document.head.append(style);
  });
}, WIDTH);

const page = await context.newPage();
const problems = [];
page.on("pageerror", (e) => problems.push(String(e)));

for (const component of COMPONENTS) {
  if (only.size && !only.has(component.slug)) continue;
  const entries = Object.values(index.entries).filter(
    (e) => e.type === "story" && e.title === component.title,
  );
  const out = { ...component, props: [...(component.props ?? []), "textSize"], variants: [] };
  await mkdir(join(OUT, component.slug), { recursive: true });
  const rows =
    component.variants ??
    Object.entries(component.stories).map(([story, variant]) => ({ story, variant }));
  for (const { story: storyName, args: storyArgs, variant: storyVariant } of rows) {
    const entry = entries.find((e) => e.name === storyName);
    if (!entry) throw new Error(`${component.title}: no story "${storyName}"`);
    for (const textSize of TEXT_SIZES) {
      const variant = { ...storyVariant, textSize };
      await page.goto(
        `${ORIGIN}/iframe.html?id=${entry.id}&viewMode=story&globals=theme:light&args=${[`textSize:${textSize}`, storyArgs].filter(Boolean).join(";")}`,
      );
      await page.waitForSelector("figure.chart .chart__plot svg", { timeout: 20_000 });
      // A story whose meta has no textSize control would ignore the URL arg.
      const sizeClass = await page.evaluate(() =>
        [...document.querySelector("figure.chart").classList].find((c) =>
          c.startsWith("chart--text-"),
        ),
      );
      if ((sizeClass ?? "chart--text-md") !== `chart--text-${textSize}`) {
        throw new Error(
          `${component.title} / ${storyName}: drew ${sizeClass ?? "md"}, not ${textSize}`,
        );
      }
      await page.evaluate(() => document.fonts.ready);
      // Unovis draws on the next frames after mount and again after the fonts load.
      await page.waitForTimeout(600);
      if (!(await page.evaluate(() => "__chartExport" in window))) {
        await page.addScriptTag({ content: serializer });
      }
      const part = await page.evaluate(() => {
        const figure = document.querySelector("figure.chart");
        const f = figure.getBoundingClientRect();
        const box = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x - f.x, y: r.y - f.y, w: r.width, h: r.height };
        };
        const text = (sel) => figure.querySelector(sel)?.textContent ?? null;
        const keyColor = (el) => el?.style.getPropertyValue("--chart-key-color").trim() || null;
        const plot = figure.querySelector(".chart__plot");
        const svg = window.__chartExport.serializeChartSvg(figure, { tokens: true });
        // A donut's centre: Unovis' central label (the value) and sub-label.
        const [centerValue, centerLabel] = [
          ...plot.querySelectorAll("svg text[class*='central-label']"),
        ].map((t) => t.textContent.trim());
        const scale = figure.querySelector(".chart__scale");
        return {
          kind: [...figure.classList].find((c) => c.startsWith("chart--"))?.slice(7),
          figure: box(figure),
          label: text(".chart__label"),
          description: text(".chart__description"),
          legend: [...figure.querySelectorAll(".chart__legend-item")].map((b) => {
            const key = b.querySelector(".chart__key");
            return {
              label: b.querySelector(".chart__legend-label")?.textContent,
              shape: [...key.classList].find((c) => c.startsWith("chart__key--"))?.slice(12),
              color: keyColor(key),
              pressed: b.getAttribute("aria-pressed") === "true",
              locked: b.getAttribute("aria-disabled") === "true",
            };
          }),
          scale: scale && {
            kind: [...scale.classList].find((c) => c.startsWith("chart__scale--"))?.slice(14),
            label: text(".chart__scale-label"),
            colors: [...scale.querySelectorAll(".chart__scale-step")].map(keyColor),
            low: text(".chart__scale-low"),
            middle: text(".chart__scale-middle"),
            high: text(".chart__scale-high"),
            box: box(scale),
          },
          tableToggle: Boolean(figure.querySelector(".chart__view-toggle")),
          keyboard: Boolean(figure.querySelector(".chart__focus")),
          rows: figure.querySelectorAll(".chart__table tbody tr").length,
          plot: box(plot),
          center: centerValue || centerLabel ? { value: centerValue, label: centerLabel } : null,
          svg,
        };
      });

      // A readout to show over the plot: step to the middle row by keyboard.
      let readout = null;
      if (part.keyboard && part.rows) {
        await page.focus("figure.chart .chart__focus");
        const steps = Math.max(1, Math.ceil(part.rows / 2));
        for (let i = 0; i < steps; i++) await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(250);
        readout = await page.evaluate(() => {
          const figure = document.querySelector("figure.chart");
          const plot = figure.querySelector(".chart__plot").getBoundingClientRect();
          const el = [...document.querySelectorAll(".chart-readout")].find(
            (r) => r.getBoundingClientRect().width > 0,
          );
          if (!el) return null;
          const shell = el.closest("[class*='tooltip']") ?? el;
          const r = shell.getBoundingClientRect();
          return {
            title: el.querySelector(".chart-readout__title")?.textContent ?? null,
            rows: [...el.querySelectorAll(".chart-readout__row")].map((row) => {
              const key = row.querySelector(".chart-readout__key");
              return {
                shape: key
                  ? [...key.classList].find((c) => c.startsWith("chart-readout__key--"))?.slice(20)
                  : null,
                color: key?.style.getPropertyValue("--chart-key-color").trim() || null,
                label: row.querySelector(".chart-readout__label")?.textContent ?? "",
                value: row.querySelector(".chart-readout__value")?.textContent ?? "",
              };
            }),
            box: { x: r.x - plot.x, y: r.y - plot.y, w: r.width, h: r.height },
          };
        });
        await page.keyboard.press("Escape");
      }

      const file = `${kebab([storyName, storyArgs].filter(Boolean).join(" "))}--${textSize}.svg`;
      await writeFile(join(OUT, component.slug, file), part.svg);
      const { svg, ...rest } = part;
      const viewBox = svg
        .match(/viewBox="([^"]+)"/)?.[1]
        .split(/\s+/)
        .map(Number);
      out.variants.push({
        story: storyName,
        variant,
        file,
        bytes: svg.length,
        viewBox,
        ...rest,
        readout,
      });
      process.stdout.write(
        `${component.slug} / ${storyName} / ${textSize}: ${(svg.length / 1024).toFixed(1)} KB, plot ${Math.round(part.plot.w)}×${Math.round(part.plot.h)}, legend ${part.legend.length}${part.scale ? ", scale" : ""}${readout ? ", readout" : ""}\n`,
      );
    }
  }
  await writeFile(join(OUT, `${component.slug}.json`), JSON.stringify(out, null, 2) + "\n");
}

await browser.close();
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
