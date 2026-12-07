/**
 * Release gate for the icon adapters: `pnpm --filter @ui-organized/angular test:smoke`.
 *
 * Two failures this catches that nothing else does.
 *
 * **A renamed upstream export.** The adapters name ~55 constants each out of
 * catalogues of thousands, and `@ng-icons` renames one now and then to follow
 * its upstream. A build against the installed version catches that — but a
 * consumer resolving a *different* minor gets ESM live bindings, where a missing
 * export is `undefined` rather than an error. `Icon` then renders nothing, for
 * one icon, silently.
 *
 * **An entry that is not markup.** `resolveSystemGlyph` picks the solid cut
 * with `solid ?? outline`, and `??` passes an empty string straight through. A
 * blank entry would render an empty `<svg>` rather than falling back.
 *
 * **A component that names its own glyph with a string.** A component draws
 * its icons through `glyph()`, because Angular reads a string on `uioIcon` as a
 * native icon name: one the app may never have registered. Clipboard's copy and
 * check, and DateInput's and DateTimeInput's calendar, shipped as strings and
 * drew nothing. The lint gate catches a literal in a template; this renders the
 * built components with only the set registered, no names, and looks for the
 * `<svg>`. The browser parity gate can't: it activates an icon set for `Icon`
 * alone, so every other component is compared with no icons drawn.
 *
 * It cannot catch the tree-shaking failure — importing a module is precisely
 * what defeats tree-shaking — so `sideEffects` in package.json is still on
 * trust. React covers that with `examples/icon-smoke`; an Angular equivalent is
 * worth having and is not this.
 */
// ng-packagr emits partially-compiled output, which plain Node cannot evaluate
// without either the Angular Linker or the JIT compiler. Importing the compiler
// is what a JIT consumer does, and it has to come before the package.
import "@angular/compiler";
import { SYSTEM_GLYPHS } from "@ui-organized/core";
import { getIconSet, registeredLibraries } from "../dist/fesm2022/ui-organized-angular.mjs";

const ADAPTERS = [
  { library: "lucide", entry: "../dist/fesm2022/ui-organized-angular-icons-lucide.mjs" },
  { library: "tabler", entry: "../dist/fesm2022/ui-organized-angular-icons-tabler.mjs" },
  { library: "heroicons", entry: "../dist/fesm2022/ui-organized-angular-icons-heroicons.mjs" },
];

const problems = [];

for (const { library, entry } of ADAPTERS) {
  await import(entry);
  const set = getIconSet(library);
  if (!set) {
    problems.push(`${library}: importing ${entry} registered nothing`);
    continue;
  }

  for (const name of SYSTEM_GLYPHS) {
    const markup = set.outline[name];
    if (typeof markup !== "string" || !markup.trimStart().startsWith("<svg")) {
      problems.push(`${library}: outline "${name}" is ${JSON.stringify(markup)?.slice(0, 40)}`);
    }
  }

  for (const [name, markup] of Object.entries(set.solid ?? {})) {
    if (typeof markup !== "string" || !markup.trimStart().startsWith("<svg")) {
      problems.push(`${library}: solid "${name}" is ${JSON.stringify(markup)?.slice(0, 40)}`);
    }
  }

  // The one custom property the whole shared `svgProps` rests on. If a pack ever
  // stops emitting it, stroke scaling goes silently dead — every icon renders at
  // the pack's own default weight and nothing errors.
  const sample = set.outline.check;
  if (typeof sample === "string" && !sample.includes("--ng-icon__stroke-width")) {
    problems.push(`${library}: markup no longer reads --ng-icon__stroke-width`);
  }
}

// ── The components' own glyphs, rendered ──────────────────────────────────
//
// jsdom, with the built package and the JIT compiler, the way
// `examples/angular-table-smoke` runs it. The Lucide set is registered by the
// import above and no icon is registered by name, so only a glyph can draw.
const { JSDOM } = await import("jsdom");
const dom = new JSDOM(`<!doctype html><html><body><app-root></app-root></body></html>`, {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
const defineGlobal = (name, value) =>
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in globalThis) continue;
  const value = dom.window[key];
  if (typeof value === "function" || (value && typeof value === "object")) defineGlobal(key, value);
}
defineGlobal("window", dom.window);
defineGlobal("document", dom.window.document);
defineGlobal("navigator", dom.window.navigator);

const { Component, provideZonelessChangeDetection } = await import("@angular/core");
const { bootstrapApplication } = await import("@angular/platform-browser");
const { UioClipboard, UioDateInput, UioDateTimeInput } =
  await import("../dist/fesm2022/ui-organized-angular.mjs");

class GlyphHost {}
Component({
  selector: "app-root",
  standalone: true,
  imports: [UioClipboard, UioDateInput, UioDateTimeInput],
  template: `
    <div uioClipboard value="https://ui-organized.dev"></div>
    <div uioDateInput label="Start date"></div>
    <div uioDateTimeInput label="Starts at"></div>
  `,
})(GlyphHost);

const warned = [];
const realWarn = console.warn;
console.warn = (...args) => warned.push(String(args[0]).split("\n")[0]);
try {
  const app = await bootstrapApplication(GlyphHost, {
    providers: [provideZonelessChangeDetection()],
  });
  await app.whenStable();
  const doc = dom.window.document;
  const drawn = [
    // By host attribute: each component writes its own id over the host's.
    ["Clipboard's copy glyph", "[uioClipboard] [data-part=trigger] .clipboard__indicator svg"],
    ["DateInput's calendar glyph", "[uioDateInput] .input-affix__action svg"],
    ["DateTimeInput's calendar glyph", "[uioDateTimeInput] .input-affix__action svg"],
  ];
  for (const [what, selector] of drawn) {
    if (!doc.querySelector(selector)) problems.push(`${what} drew nothing (${selector})`);
  }
  app.destroy();
} catch (error) {
  problems.push(`rendering the components threw: ${error.stack ?? error}`);
} finally {
  console.warn = realWarn;
}
for (const line of warned) problems.push(`warned while rendering: ${line}`);

if (problems.length) {
  console.error(`\nx icon adapters: ${problems.length} problem(s)\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

const solid = ADAPTERS.map(({ library }) => {
  const count = Object.keys(getIconSet(library).solid ?? {}).length;
  return `${library} ${SYSTEM_GLYPHS.length}${count ? `+${count} solid` : ""}`;
}).join(", ");
console.log(`✓ icon adapters register real markup: ${solid}`);
console.log(`  registered: ${registeredLibraries().join(", ")}`);
console.log("✓ the components' own glyphs draw: Clipboard, DateInput, DateTimeInput");
