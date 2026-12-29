import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Browser, BrowserError, findBrowser, type Page } from "./browser.js";
import * as probe from "./probe.js";

/**
 * Opens a page in a real browser and reports what only shows when it's running:
 * the colours that ended up behind the text, what the browser calls each control,
 * where Tab goes and whether you can see it, what doesn't fit, and what a short
 * window can't reach.
 */
type Severity = "high" | "medium" | "low";
export const CHECKS: Record<string, { severity: Severity; skill: string; fix: string }> = {
  "text-contrast": { severity: "high", skill: "ui-foundations", fix: "Use a text token that reads on this surface. Over a photo, put a scrim or a solid panel behind the words." },
  "text-overlap": { severity: "high", skill: "ui-layout", fix: "Words sit on other words. Let the box size to its content, wrap, or give the columns room." },
  "hover-contrast": { severity: "medium", skill: "ui-foundations", fix: "A shared hover style is winning over this variant. Give the variant a hover background of its own." },
  "text-spacing": { severity: "medium", skill: "ui-accessibility", fix: "WCAG 1.4.12. Let the box grow with its words: min-height instead of height, and wrapping." },
  "off-token": { severity: "low", skill: "ui-foundations", fix: "The page shows a value your tokens don't have. Find where it comes from: often script, a library or an old stylesheet." },
  "page-overflow": { severity: "high", skill: "ui-layout", fix: "Let it shrink: min-width: 0, max-width: 100%, wrapping, or its own scroll area." },
  "cut-off": { severity: "high", skill: "ui-layout", fix: "Nobody with a short window can reach it. Let the page scroll, or the pane it's in: overflow-y: auto, and min-height: 0 on its flex or grid parents." },
  "end-covered": { severity: "medium", skill: "ui-layout", fix: "A fixed bar hides the end of the page. Give the page padding of the bar's height plus env(safe-area-inset-bottom), or make the bar sticky." },
  "pinned-space": { severity: "medium", skill: "ui-layout", fix: "Too much stays put to read past. Unpin all but one bar when the window is short: @media (max-height: 30rem)." },
  "scroll-trap": { severity: "medium", skill: "ui-layout", fix: "A big scrolling area inside a scrolling page catches the wheel and the thumb. Let one of them scroll." },
  "no-name": { severity: "high", skill: "ui-accessibility", fix: "Give it visible text, a label, or aria-label for the action." },
  "focus-invisible": { severity: "high", skill: "ui-accessibility", fix: "Add a :focus-visible outline, 2px, at least 3:1." },
  "focus-lost": { severity: "high", skill: "ui-accessibility", fix: "Hidden content can't take focus. Use display: none, visibility: hidden or inert while it's closed." },
  "load-error": { severity: "high", skill: "ui-performance", fix: "Fix it first. What failed may change everything else here." },
  "focus-faint": { severity: "medium", skill: "ui-accessibility", fix: "The change under focus is below 3:1. Use a stronger ring colour." },
  "focus-covered": { severity: "medium", skill: "ui-accessibility", fix: "Something fixed covers the focused control. Set scroll-padding to that bar's height." },
  "small-target": { severity: "medium", skill: "ui-platforms", fix: "At least 24×24px, and 44 on touch. Padding counts." },
  "clipped-text": { severity: "medium", skill: "ui-layout", fix: "Let the box grow, or truncate on purpose with an ellipsis and a way to read it all." },
  "broken-image": { severity: "medium", skill: "ui-performance", fix: "Fix the source, and design what shows when it's missing." },
  headings: { severity: "medium", skill: "ui-accessibility", fix: "One h1, then no skipped levels. Style is separate from level." },
  document: { severity: "medium", skill: "ui-accessibility", fix: "Set lang, a title and one main landmark." },
  "link-mismatch": { severity: "high", skill: "ui-content", fix: "The link goes somewhere other than the number or address it shows. Check which is right, then make both the same." },
  "page-head": { severity: "medium", skill: "ui-content", fix: "It shows in tabs, search results and shared links. Write a title for this page, and give share images a whole https address." },
  "lost-without-motion": { severity: "high", skill: "ui-motion", fix: "With reduced motion on, its entrance never runs and it stays invisible. Let it rest visible, and hide it only inside the animation." },
  "motion-not-reduced": { severity: "medium", skill: "ui-motion", fix: "Stop it under prefers-reduced-motion." },
  "layout-shift": { severity: "medium", skill: "ui-performance", fix: "Reserve space: width and height on media, a size for late content, matched fallback fonts." },
  "tiny-text": { severity: "medium", skill: "ui-foundations", fix: "12px is the floor." },
  "tight-target": { severity: "low", skill: "ui-platforms", fix: "Fine with a mouse. On a phone, grow the hit area to 44px." },
  stretched: { severity: "low", skill: "ui-layout", fix: "Cap the form or the column at about 640px, and let buttons keep their natural width." },
  "long-lines": { severity: "low", skill: "ui-layout", fix: "Cap running text at about 65ch." },
};

export interface Finding extends probe.Found {
  /** Such as `375 dark`. */
  at: string[];
}

export interface LookOptions {
  url: string;
  widths: number[];
  shots: string;
  /** Milliseconds, or a selector to wait for. */
  wait?: string | undefined;
  /** Pictures from an earlier run, to say what changed. */
  compare?: string | undefined;
  /** Whether a value the page shows is in the project's tokens, or the nearest one that is. */
  known?: ((role: Worn["role"], value: string) => { ok: boolean; near?: string | undefined }) | undefined;
}

export interface LookResult {
  url: string;
  modes: string[];
  widths: number[];
  findings: Finding[];
  shots: string[];
  stops: number;
  notes: string[];
  /** With `compare`: each picture that isn't the same, and a marked copy of it. */
  changes?: { shot: string; detail: string; marked?: string }[];
}

type Worn = Awaited<ReturnType<typeof probe.worn>>[number];

export function toUrl(input: string, cwd: string): string {
  if (/^https?:\/\//.test(input)) return input;
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(input)) return `http://${input}`;
  if (/^[a-z][a-z+.-]+:/i.test(input) && !/^[a-z]:[\\/]/i.test(input)) throw new BrowserError(`look opens http, https and files, not ${input.split(":")[0]}:`);
  const path = resolve(cwd, input);
  if (!existsSync(path)) throw new BrowserError(`No file at ${input}. For a running app, give its address: http://localhost:3000`);
  return pathToFileURL(path).href;
}

const HEIGHT = (width: number): number => (width < 600 ? 812 : 800);
const MAX = 10_000;

export async function look(options: LookOptions): Promise<LookResult> {
  const path = findBrowser();
  if (!path) throw new BrowserError("No Chrome, Edge or Chromium found. Set CHROME_PATH to one, or use the browser tools you have.");
  const browser = await Browser.open(path);
  const found = new Map<string, Finding>();
  const add = (f: probe.Found, at: string): void => {
    const key = `${f.rule}|${f.where}`;
    const before = found.get(key);
    if (!before) found.set(key, { ...f, at: [at] });
    else if (!before.at.includes(at)) before.at.push(at);
  };
  const shots: string[] = [];
  const notes: string[] = [];
  mkdirSync(options.shots, { recursive: true });

  try {
    const lab = await browser.page();
    let dark = false;
    let toggle: string | undefined;
    let stops = 0;
    let shown: string[] = [];

    const visit = async (width: number, mode: "light" | "dark", first: boolean): Promise<void> => {
      const page = await browser.page();
      const at = `${width}${mode === "dark" ? " dark" : ""}`;
      const touch = width < 600;
      try {
        await Promise.all(["Page.enable", "Runtime.enable", "Network.enable", "Log.enable"].map((m) => page.send(m)));
        const sheets: string[] = [];
        if (first) {
          page.on("CSS.styleSheetAdded", (p) => sheets.push((p.header as { styleSheetId: string }).styleSheetId));
          await page.send("DOM.enable");
          await page.send("CSS.enable");
          page.on("Runtime.exceptionThrown", (p) => {
            const d = p.exceptionDetails as { text: string; exception?: { description?: string } };
            add({ rule: "load-error", where: "script", detail: (d.exception?.description ?? d.text).split("\n")[0]!.slice(0, 160) }, at);
          });
          page.on("Network.responseReceived", (p) => {
            const r = p.response as { status: number; url: string };
            if (r.status >= 400 && !/favicon/.test(r.url)) add({ rule: "load-error", where: r.url.replace(/\?.*/, "").slice(-80), detail: `answered ${r.status}` }, at);
          });
        }
        await page.send("Emulation.setDeviceMetricsOverride", { width, height: HEIGHT(width), deviceScaleFactor: 1, mobile: touch });
        // Several tabs are open, and only one can be the focused one. Each has to behave as if it were.
        await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
        if (touch) await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });
        const media = (extra: { name: string; value: string }[] = []): Promise<unknown> => page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: mode }, ...extra] });
        await media();
        await page.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput&&!e.sources.some(s=>/pin-spacer/.test(String(s.node?.className))))window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})" });
        const loaded = new Promise<void>((r) => page.on("Page.loadEventFired", () => r()));
        const nav = await page.send<{ errorText?: string }>("Page.navigate", { url: options.url });
        if (nav.errorText) throw new BrowserError(`${options.url} didn't open: ${nav.errorText}`);
        await Promise.race([loaded, new Promise((r) => setTimeout(r, 20_000).unref())]);
        const wait = options.wait ?? "300";
        if (/^\d+$/.test(wait)) await new Promise((r) => setTimeout(r, Number(wait)));
        else if (!(await page.run(async (s: string) => { for (let i = 0; i < 100; i++) { if (document.querySelector(s)) return true; await new Promise((r) => setTimeout(r, 100)); } return false; }, wait))) notes.push(`${wait} never appeared at ${at}.`);

        const natural = await page.run(probe.look);
        if (mode === "dark" && toggle) await page.run(probe.setDark, toggle, true);
        const height = Math.min(MAX, await page.run(probe.settle));
        if (first) {
          shown = await page.run(probe.shown);
          const cls = await page.run(() => (window as unknown as { __cls: number }).__cls);
          if (cls > 0.1) add({ rule: "layout-shift", where: "page", detail: `${cls.toFixed(2)} while loading, over the 0.1 limit` }, at);
          // Whether there's a dark theme at all: the setting, or a class or attribute the styles
          // mention. Read through the browser, because a page can't read every stylesheet it uses.
          await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
          dark = (await page.run(probe.look)) !== natural;
          if (!dark) {
            const css = (await Promise.all(sheets.map((styleSheetId) => page.send<{ text: string }>("CSS.getStyleSheetText", { styleSheetId }).then((r) => r.text, () => "")))).join("\n");
            const switches = new Set([...css.matchAll(/(?:^|[\s,}:(&])(?:html|:root|body)?(?:\.(dark(?:-mode|-theme)?)|\[([\w-]+)=["']?dark["']?\])(?![\w-])/g)].map((m) => m[1] ?? `${m[2]}=dark`));
            for (const theme of switches) {
              // A section can be `.dark` on a page with no dark theme. If the page uses it that way,
              // it only counts as a theme when it changes variables.
              const [key, value] = theme.split("=") as [string, string | undefined];
              const selector = value ? `[${key}=dark]` : `.${key}`;
              const swaps = new RegExp(`${value ? `\\[${key}=["']?dark["']?\\]` : `\\.${key}(?![\\w-])`}\\s*(?:,[^{}]*)?\\{[^}]*--[\\w-]+\\s*:`).test(css);
              if (!swaps && (await page.run((s: string) => !!document.body.querySelector(s), selector))) continue;
              await page.run(probe.setDark, theme, true);
              dark = (await page.run(probe.look)) !== natural;
              await page.run(probe.setDark, theme, false);
              if (dark) {
                toggle = theme;
                break;
              }
            }
          }
          await media();
          await media([{ name: "prefers-reduced-motion", value: "reduce" }]);
          await new Promise((r) => setTimeout(r, 150));
          for (const f of await page.run(probe.moving)) add(f, at);
          await media();
        }
        await page.run(probe.addStyle, probe.HOLD_STILL, "ui-still");
        await new Promise((r) => setTimeout(r, 60));

        const { found: seen, runs } = await page.run(probe.inspect, touch);
        for (const f of seen) add(f, at);
        // Pictures in pieces a model can read, not one tall strip.
        if (width === 375 || width >= 1024 || options.widths.length < 3) {
          const tile = touch ? 1400 : 1000;
          for (let i = 0; i * tile < height && i < 5; i++) {
            const file = join(options.shots, `${width}-${mode}-${i + 1}.png`);
            writeFileSync(file, Buffer.from(await page.shot({ x: 0, y: i * tile, width, height: Math.min(tile, height - i * tile) }, true), "base64"));
            shots.push(file);
          }
        }
        await page.run(probe.addStyle, probe.HIDE_TEXT, "ui-hide");
        const bare = await page.shot({ x: 0, y: 0, width, height }, true);
        await page.run(probe.dropStyle, "ui-hide");
        for (const m of await lab.run(probe.measure, bare, runs)) {
          const run = runs[m.i]!;
          const needs = run.large ? 3 : 4.5;
          if (m.ratio < needs) add({ rule: "text-contrast", where: run.where, detail: `${m.ratio.toFixed(2)}:1, needs ${needs} (${m.fg} on ${m.bg}, ${Math.round(run.size)}px)` }, at);
        }
        if (first) await names(page, at, add);
        if (first && options.known) for (const f of offToken(await page.run(probe.worn), options.known)) add(f, at);
        if (width === Math.min(...options.widths) || first) {
          const before = new Set((await page.run(probe.cut)).map((f) => f.where));
          await page.run(probe.addStyle, probe.WIDE_TEXT, "ui-wide");
          for (const f of await page.run(probe.cut)) if (!before.has(f.where)) add(f, at);
          await page.run(probe.dropStyle, "ui-wide");
        }
        if (!touch && width === Math.max(...options.widths)) {
          await hover(page, lab, at, add);
          stops = Math.max(stops, await tab(page, lab, at, add));
        }
        if (mode === "light") {
          for (const f of await page.run(probe.frame)) add(f, at);
          // The same window, short: a phone on its side, or a laptop with half its screen taken.
          const short = width === Math.min(...options.widths) && touch ? [812, 375] : first && width >= 1024 ? [width, 500] : undefined;
          if (short) {
            await page.send("Emulation.setDeviceMetricsOverride", { width: short[0], height: short[1], deviceScaleFactor: 1, mobile: touch });
            await new Promise((r) => setTimeout(r, 150));
            for (const f of await page.run(probe.frame)) add(f, `${short[0]}×${short[1]}`);
          }
        }
      } finally {
        await page.close();
      }
    };

    const widest = Math.max(...options.widths);
    await visit(widest, "light", true);
    if (!dark) {
      // A theme a script chooses as the page loads only shows if it loads that way.
      const seen = await Promise.all((["light", "dark"] as const).map(async (value) => {
        const page = await browser.page();
        try {
          await page.send("Page.enable");
          await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value }] });
          const loaded = new Promise<void>((r) => page.on("Page.loadEventFired", () => r()));
          await page.send("Page.navigate", { url: options.url });
          await Promise.race([loaded, new Promise((r) => setTimeout(r, 10_000).unref())]);
          await new Promise((r) => setTimeout(r, 300));
          return await page.run(probe.look);
        } finally {
          await page.close();
        }
      }));
      dark = seen[0] !== seen[1];
    }
    // Loaded with reduced motion on from the start, because that's when scripts ask.
    const quiet = async (): Promise<void> => {
      const page = await browser.page();
      try {
        await page.send("Page.enable");
        await page.send("Emulation.setDeviceMetricsOverride", { width: widest, height: HEIGHT(widest), deviceScaleFactor: 1, mobile: false });
        await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
        const loaded = new Promise<void>((r) => page.on("Page.loadEventFired", () => r()));
        await page.send("Page.navigate", { url: options.url });
        await Promise.race([loaded, new Promise((r) => setTimeout(r, 20_000).unref())]);
        await new Promise((r) => setTimeout(r, /^\d+$/.test(options.wait ?? "") ? Number(options.wait) : 300));
        await page.run(probe.settle);
        for (const f of await page.run(probe.quiet, shown)) add(f, `${widest}`);
      } finally {
        await page.close();
      }
    };
    const rest = options.widths.filter((w) => w !== widest).map((w) => [w, "light"] as const);
    const darks = dark ? [widest, options.widths.find((w) => w === 375) ?? Math.min(...options.widths)].filter((w, i, a) => a.indexOf(w) === i).map((w) => [w, "dark"] as const) : [];
    // Two at a time: more and a slow machine starts timing out.
    const queue = [...rest, ...darks];
    await Promise.all([quiet(), ...[0, 1].map(async () => { for (let next = queue.shift(); next; next = queue.shift()) await visit(next[0], next[1], false); })]);
    if (stops >= STOPS) notes.push(`Tab was followed for ${STOPS} stops, not to the end.`);

    const changes = options.compare === undefined ? undefined : await compareShots(lab, options.compare, shots, options.shots);

    const order = { high: 0, medium: 1, low: 2 };
    for (const f of found.values()) f.at.sort((a, b) => Number(/dark/.test(a)) - Number(/dark/.test(b)) || parseInt(a) - parseInt(b));
    const findings = [...found.values()].sort((a, b) => order[CHECKS[a.rule]!.severity] - order[CHECKS[b.rule]!.severity] || a.rule.localeCompare(b.rule));
    return { url: options.url, modes: dark ? ["light", "dark"] : ["light"], widths: options.widths, findings, shots: shots.sort(), stops, notes, ...(changes ? { changes } : {}) };
  } finally {
    await browser.close();
  }
}

async function compareShots(lab: Page, dir: string, shots: string[], out: string): Promise<NonNullable<LookResult["changes"]>> {
  const changes: NonNullable<LookResult["changes"]> = [];
  for (const file of [...shots].sort()) {
    const name = basename(file);
    if (!existsSync(join(dir, name))) {
      changes.push({ shot: name, detail: "no earlier picture" });
      continue;
    }
    const [before, after] = [readFileSync(join(dir, name), "base64"), readFileSync(file, "base64")];
    const change = before === after ? null : await lab.run(probe.compared, before, after);
    if (!change) continue;
    const marked = join(out, `changed-${name}`);
    writeFileSync(marked, Buffer.from(change.marked, "base64"));
    const [x, y, w, h] = change.box;
    changes.push({ shot: name, detail: `${change.share < 0.001 ? "under 0.1" : (change.share * 100).toFixed(1)}% of it, inside ${w}×${h}px at ${x}, ${y}${change.size ? `, ${change.size}` : ""}`, marked });
  }
  const now = new Set(shots.map((s) => basename(s)));
  for (const name of readdirSync(dir).filter((f) => /^\d+-(?:light|dark)-\d+\.png$/.test(f) && !now.has(f)).sort()) changes.push({ shot: name, detail: "was there before, and isn't now" });
  return changes;
}

/** Only for a page that clearly wears this project's tokens. Otherwise everything on it would be news. */
function offToken(worn: Worn[], known: NonNullable<LookOptions["known"]>): probe.Found[] {
  const found: probe.Found[] = [];
  for (const roles of [["text", "surface", "border"], ["radius"], ["font-size"]]) {
    const mine = worn.filter((w) => roles.includes(w.role)).map((w) => ({ ...w, ...known(w.role, w.value) }));
    const total = mine.reduce((n, w) => n + w.count, 0);
    if (total < 5 || mine.reduce((n, w) => n + (w.ok ? w.count : 0), 0) / total < 0.6) continue;
    for (const w of mine.filter((m) => !m.ok).sort((a, b) => b.count - a.count).slice(0, 8)) found.push({ rule: "off-token", where: `${w.role} ${w.value}`, detail: `on ${w.count} element${w.count === 1 ? "" : "s"}, such as ${w.where}${w.near ? `. Nearest: ${w.near}` : ""}` });
  }
  return found;
}

const NAMED = new Set(["button", "link", "textbox", "searchbox", "combobox", "listbox", "checkbox", "radio", "switch", "slider", "spinbutton", "tab", "menuitem", "image", "img", "dialog", "alertdialog"]);

/** The browser's own accessibility tree, so names are what a screen reader gets. */
async function names(page: Page, at: string, add: (f: probe.Found, at: string) => void): Promise<void> {
  type Node = { nodeId: string; parentId?: string; childIds?: string[]; ignored?: boolean; role?: { value: string }; name?: { value: string }; properties?: { name: string; value: { value: unknown } }[]; backendDOMNodeId?: number };
  await page.send("DOM.enable");
  const { nodes } = await page.send<{ nodes: Node[] }>("Accessibility.getFullAXTree");
  // They arrive level by level. Read them the way a screen reader does, top to bottom.
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const live: Node[] = [];
  const stack = nodes.filter((n) => !n.parentId || !byId.has(n.parentId)).reverse();
  for (let n = stack.pop(); n; n = stack.pop()) {
    if (!n.ignored) live.push(n);
    for (const id of [...(n.childIds ?? [])].reverse()) if (byId.has(id)) stack.push(byId.get(id)!);
  }
  let last = 0;
  let tops = 0;
  for (const n of live) {
    const role = n.role?.value ?? "";
    const name = String(n.name?.value ?? "").trim();
    if (role === "heading") {
      const level = Number(n.properties?.find((p) => p.name === "level")?.value.value ?? 2);
      if (level === 1) tops++;
      if (last && level > last + 1) add({ rule: "headings", where: `h${level} "${name.slice(0, 40)}"`, detail: `follows an h${last}` }, at);
      last = level;
    } else if (NAMED.has(role) && !name && n.backendDOMNodeId) {
      const { outerHTML } = await page.send<{ outerHTML: string }>("DOM.getOuterHTML", { backendNodeId: n.backendDOMNodeId }).catch(() => ({ outerHTML: role }));
      // An empty box that holds masks or symbols for the rest of the page.
      if (/^<svg[^>]*\s(?:width|height)="0"/.test(outerHTML)) continue;
      add({ rule: "no-name", where: `${role} ${outerHTML.replace(/\s+/g, " ").slice(0, 90)}`, detail: "a screen reader says only its role" }, at);
    }
  }
  if (tops !== 1) add({ rule: "headings", where: "page", detail: tops ? `${tops} h1s` : "no h1" }, at);
  const doc = await page.run(() => ({ lang: document.documentElement.lang, title: document.title.trim() }));
  const missing = [!doc.lang && "lang", !doc.title && "title", !live.some((n) => n.role?.value === "main") && "main landmark"].filter(Boolean);
  const head = await page.run(probe.head);
  for (const f of await page.run(probe.contacts)) add(f, at);
  if (head) add({ rule: "page-head", where: "page", detail: head }, at);
  if (missing.length) add({ rule: "document", where: "page", detail: `no ${missing.join(", no ")}` }, at);
}

/** Points at one of each kind of control, where a variant can lose its background and keep its text. */
async function hover(page: Page, lab: Page, at: string, add: (f: probe.Found, at: string) => void): Promise<void> {
  const point = (x: number, y: number): Promise<unknown> => page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  const count = await page.run(probe.hoverable);
  for (let i = 0; i < count; i++) {
    const spot = await page.run(probe.aim, i);
    if (!spot) continue;
    await point(spot.x, spot.y);
    const { clip, runs } = await page.run(probe.hovered, i);
    if (!runs.length) continue;
    await page.run(probe.addStyle, probe.HIDE_TEXT, "ui-hide");
    const bare = await page.shot(clip);
    await page.run(probe.dropStyle, "ui-hide");
    for (const m of await lab.run(probe.measure, bare, runs)) {
      const needs = runs[m.i]!.large ? 3 : 4.5;
      if (m.ratio < needs) add({ rule: "hover-contrast", where: runs[m.i]!.where, detail: `${m.ratio.toFixed(2)}:1 when pointed at, needs ${needs} (${m.fg} on ${m.bg})` }, at);
    }
  }
  await point(0, 0);
}

const STOPS = 40;

/** Presses Tab for real, and compares each control with and without focus. */
async function tab(page: Page, lab: Page, at: string, add: (f: probe.Found, at: string) => void): Promise<number> {
  await page.run(() => scrollTo(0, 0));
  const seen = new Set<number>();
  for (let i = 0; i < STOPS; i++) {
    for (const type of ["rawKeyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    const stop = await page.run(probe.focused);
    if (!stop || seen.has(stop.id)) break;
    seen.add(stop.id);
    if (stop.hidden) {
      add({ rule: "focus-lost", where: stop.where, detail: "takes focus while off screen or hidden" }, at);
      continue;
    }
    if (stop.covered) add({ rule: "focus-covered", where: stop.where, detail: `under ${stop.covered}` }, at);
    const compare = async (): Promise<{ ratio: number; pixels: number }> => {
      const on = await page.shot(stop.clip);
      await page.run(probe.unfocus);
      const off = await page.shot(stop.clip);
      return on === off ? { ratio: 1, pixels: 0 } : lab.run(probe.difference, off, on);
    };
    let change = await compare();
    if (change.pixels < 12) {
      // Look twice before saying it: a busy machine can take the picture before the ring is painted.
      await page.run(probe.refocus, stop.id);
      await new Promise((r) => setTimeout(r, 120));
      change = await compare();
    }
    if (change.pixels < 12) add({ rule: "focus-invisible", where: stop.where, detail: "looks the same with and without focus" }, at);
    else if (change.ratio < 1.5) add({ rule: "focus-faint", where: stop.where, detail: `the change is ${change.ratio}:1` }, at);
  }
  return seen.size;
}

export function formatLook(result: LookResult, limit: number): string {
  const lines = [`${result.url}  at ${result.widths.join(", ")}px in ${result.modes.join(" and ")}${result.modes.length === 1 ? " (no dark theme found)" : ""}, ${result.stops} Tab stops`];
  if (!result.findings.length) lines.push("Nothing found by measuring.");
  for (const rule of new Set(result.findings.map((f) => f.rule))) {
    const { severity, skill, fix } = CHECKS[rule]!;
    const group = result.findings.filter((f) => f.rule === rule);
    lines.push("", `${severity.toUpperCase()} ${rule} ×${group.length} (${skill})`, `  ${fix}`);
    for (const f of group.slice(0, limit)) lines.push(`  ${f.where}: ${f.detail}  [${f.at.join(", ")}]`);
    if (group.length > limit) lines.push(`  and ${group.length - limit} more (--limit ${group.length})`);
  }
  lines.push(...result.notes.map((n) => `\nNote: ${n}`));
  if (result.changes) lines.push("", result.changes.length ? `Changed since the earlier pictures (${result.changes.length} of ${result.shots.length}):` : "Same as the earlier pictures.", ...result.changes.map((c) => `  ${c.shot}: ${c.detail}${c.marked ? `\n    marked in ${c.marked}` : ""}`));
  lines.push("", "Now look at it. Measuring can't tell you whether it's any good:", ...result.shots.map((s) => `  ${s}`));
  return lines.join("\n");
}

export const shotsDir = (): string => mkdtempSync(join(tmpdir(), "ui-look-"));
