#!/usr/bin/env node
/**
 * Prints the DATA build-component.js takes for one component, from
 * extract.mjs's output: `node tooling/figma-charts/prepare.mjs <slug> <pageId>`.
 * The SVG frames must already be on that page, imported by upload_assets
 * under the names this prints (`<slug>--<story>`).
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const [slug, pageId] = process.argv.slice(2);
if (!slug || !pageId) throw new Error("usage: prepare.mjs <slug> <pageId>");
const out = JSON.parse(
  await readFile(fileURLToPath(new URL(`./out/${slug}.json`, import.meta.url)), "utf8"),
);
const round = (box) =>
  box && { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.w), h: Math.round(box.h) };
const data = {
  pageId,
  name: out.name,
  title: out.title.split("/").pop(),
  slug: out.slug,
  props: out.props ?? [],
  gridToggle: out.gridToggle !== false,
  description: `${out.description} The plot is the coded chart's own drawing at 560 px wide.`,
  variants: out.variants.map((v) => ({
    frame: `${out.slug}--${v.file.replace(/\.svg$/, "")}`,
    variant: v.variant,
    label: v.label,
    description: v.description,
    legend: v.legend.map(({ label, shape, color, pressed }) => ({ label, shape, color, pressed })),
    scale: v.scale && {
      kind: v.scale.kind,
      label: v.scale.label,
      low: v.scale.low,
      middle: v.scale.middle,
      high: v.scale.high,
    },
    tableToggle: v.tableToggle,
    center: v.center ?? null,
    plot: round(v.plot),
    viewBox: v.viewBox,
    readout: v.readout && {
      title: v.readout.title,
      rows: v.readout.rows,
      box: round(v.readout.box),
    },
  })),
};
process.stdout.write(JSON.stringify(data));
