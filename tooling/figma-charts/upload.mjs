#!/usr/bin/env node
/**
 * Posts one component's SVGs to the upload URLs upload_assets handed out, in
 * the component's variant order, and then its build data:
 *
 *   node tooling/figma-charts/upload.mjs <slug> <pageId> <url> ... <url for the data>
 *
 * Figma imports each SVG as a frame named `<slug>--<story>` on the page the
 * URLs were made for, the name build-component.js looks for. The data goes up
 * as an SVG holding one text, `<slug>--data`: JSON of prepare.mjs's output and
 * build-component.js's source, so nothing has to be pasted into a script or
 * kept in the Figma file. The loader reads it, removes it and runs the build:
 *
 *   const page = await figma.getNodeByIdAsync(PAGE_ID);
 *   await figma.setCurrentPageAsync(page);
 *   const holder = page.children.find((n) => n.name === `${SLUG}--data`);
 *   const { data, builder } = JSON.parse(holder.findOne((n) => n.type === "TEXT").characters);
 *   holder.remove();
 *   return await new Function(`return async (figma, DATA) => {\n${builder}\n}`)()(figma, data);
 *
 * The builder travels as a JSON string because an SVG text collapses newlines,
 * which would let its line comments swallow the code after them.
 */
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const [slug, pageId, ...urls] = process.argv.slice(2);
const dir = fileURLToPath(new URL(`./out/`, import.meta.url));
const out = JSON.parse(await readFile(`${dir}${slug}.json`, "utf8"));
if (urls.length !== out.variants.length + 1) {
  throw new Error(
    `${slug} has ${out.variants.length} variants and its data: expected ${out.variants.length + 1} URLs, got ${urls.length}`,
  );
}
const data = JSON.parse(
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./prepare.mjs", import.meta.url)), slug, pageId],
    {
      encoding: "utf8",
    },
  ),
);
const builder = await readFile(
  fileURLToPath(new URL("./build-component.js", import.meta.url)),
  "utf8",
);
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const holder = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text x="0" y="10" font-family="Inter" font-size="10">${escape(JSON.stringify({ data, builder }))}</text></svg>`;

const files = [
  ...(await Promise.all(
    out.variants.map(async (v) => [
      `${slug}--${v.file}`,
      await readFile(`${dir}${slug}/${v.file}`),
    ]),
  )),
  [`${slug}--data.svg`, Buffer.from(holder)],
];
await Promise.all(
  files.map(async ([name, svg], i) => {
    const body = new FormData();
    body.append("file", new Blob([svg], { type: "image/svg+xml" }), name);
    const res = await fetch(urls[i], { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    process.stdout.write(`${name}: ${res.status} ${json.placedOnNodeId ?? json.error ?? ""}\n`);
    if (!res.ok) process.exitCode = 1;
  }),
);
