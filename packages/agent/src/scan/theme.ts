import { contrast, distance, fromLch, parseColor, toHex, toLch, type Color, type Lch } from "./color.js";

/**
 * A complete light and dark theme from the few choices a designer makes.
 *
 * Which brand colour, which paper, which typefaces: those come from the subject,
 * so a person or the agent picks them. Everything after that is arithmetic, and
 * is solved here rather than guessed: every text colour clears its ratio on
 * every surface it can sit on, in both modes, by construction.
 */
export interface ThemeInput {
  brand: string;
  accent?: string | undefined;
  /** Tints the greys. Very light or very dark, it's used as that mode's background as it is. */
  neutral?: string | undefined;
  heading?: string | undefined;
  body?: string | undefined;
  /** Base size in px and the ratio between steps. */
  type: [number, number];
  radius: number;
  /** The spacing unit in px. */
  space: number;
  /** AAA asks 7:1 of text and 4.5:1 of muted text's floor. */
  level: "aa" | "aaa";
}

export type Mode = "light" | "dark";
export type Palette = Record<string, string>;
export interface Theme {
  colors: Record<Mode, Palette>;
  /** The lowest ratio of each kind, by mode. */
  checks: { pair: string; needs: number; light: number; dark: number }[];
  notes: string[];
}

const WHITE = parseColor("#fff")!;
const BLACK = parseColor("#000")!;
const floor2 = (n: number): number => Math.floor(n * 100) / 100;
const hueGap = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

/** The lightness nearest `from.l` that clears `ratio` on every background, moving away from them. */
function solve(from: Lch, on: Color[], ratio: number, mode: Mode): Color {
  const step = mode === "light" ? -0.004 : 0.004;
  for (let l = from.l; l >= 0 && l <= 1; l += step) {
    const c = fromLch({ ...from, l });
    if (on.every((bg) => contrast(c, bg) >= ratio)) return c;
  }
  return mode === "light" ? BLACK : WHITE;
}

/** White or near-black, whichever reads better on a fill. White wins when both pass, as people expect. */
function onFill(fill: Color, ink: Color, ratio: number): Color {
  if (contrast(WHITE, fill) >= ratio) return WHITE;
  if (contrast(ink, fill) >= ratio) return ink;
  return contrast(BLACK, fill) >= contrast(WHITE, fill) ? BLACK : WHITE;
}

const STATUS: [string, number, number][] = [["danger", 27, 0.19], ["warning", 72, 0.15], ["success", 150, 0.14], ["info", 245, 0.14]];

export function buildTheme(input: ThemeInput): Theme {
  const brand = parseColor(input.brand);
  if (!brand) throw new Error(`"${input.brand}" isn't a colour. Use hex, rgb(), hsl() or oklch().`);
  for (const other of [input.accent, input.neutral]) if (other && !parseColor(other)) throw new Error(`"${other}" isn't a colour. Use hex, rgb(), hsl() or oklch().`);
  const b = toLch(brand);
  const neutral = input.neutral ? toLch(parseColor(input.neutral)!) : { l: 0.5, c: b.c < 0.02 ? 0 : 0.007, h: b.h };
  const text = input.level === "aaa" ? 7 : 4.5;
  const notes: string[] = [];
  const colors = {} as Record<Mode, Palette>;
  const lows: Record<Mode, Map<string, [number, number]>> = { light: new Map(), dark: new Map() };

  for (const mode of ["light", "dark"] as const) {
    const light = mode === "light";
    const own = light ? neutral.l > 0.9 : neutral.l < 0.3;
    const tint = Math.min(neutral.c, 0.03);
    const base: Lch = own ? neutral : { l: light ? 0.985 : 0.17, c: light ? tint * 0.6 : tint, h: neutral.h };
    const grey = (l: number, c = tint): Color => fromLch({ l: Math.min(1, Math.max(0, l)), c, h: neutral.h });

    const background = own ? parseColor(input.neutral!)! : fromLch(base);
    // Raised is lighter in both modes. On near-white paper there's no room, so the shadow does it.
    const surface = light ? grey(Math.min(1, base.l + 0.03), base.c * 0.4) : grey(base.l + 0.035);
    const raised = light ? surface : grey(base.l + 0.075);
    const sunken = light ? grey(base.l - 0.03, base.c) : grey(base.l - 0.03);
    const beds = [background, surface, raised, sunken];

    const ink = solve({ l: light ? 0.22 : 0.95, c: tint, h: neutral.h }, beds, Math.max(text, 7), mode);
    const muted = solve({ l: light ? 0.52 : 0.68, c: tint, h: neutral.h }, beds, text, mode);
    const p: Record<string, Color> = {
      background, surface, "surface-raised": raised, "surface-sunken": sunken,
      text: ink, "text-muted": muted,
      border: grey(light ? base.l - 0.1 : base.l + 0.14),
      "border-strong": solve({ l: light ? 0.68 : 0.5, c: tint, h: neutral.h }, beds, 3, mode),
    };

    const fills: [string, Lch, boolean][] = [["primary", b, true]];
    if (input.accent) fills.push(["accent", toLch(parseColor(input.accent)!), true]);
    for (const [name, h, c] of STATUS) fills.push([name, { l: name === "warning" ? 0.78 : light ? 0.55 : 0.62, c, h }, false]);
    for (const [name, lch, chosen] of fills) {
      const given = chosen ? parseColor(name === "primary" ? input.brand : input.accent!)! : fromLch(lch);
      // The brand is used exactly as given, unless a dark page would swallow it.
      let fill = given;
      if (!light && contrast(fill, background) < 3) {
        fill = solve(lch, [background], 3, mode);
        if (chosen) notes.push(`${name} is lightened in dark mode, from ${toHex(given)} to ${toHex(fill)}, so it stands out from the page.`);
      }
      const dim = light ? ink : background;
      // Nobody chose the status shades, so they move until their label reads.
      if (!chosen && Math.max(contrast(WHITE, fill), contrast(dim, fill)) < text) fill = solve(toLch(fill), [light ? WHITE : dim], text, mode);
      const on = onFill(fill, dim, text);
      const f = toLch(fill);
      // Away from the label, so hovering never costs contrast. A very pale fill has
      // contrast to spare and nowhere lighter to go, so it darkens.
      const away = contrast(on, BLACK) > contrast(on, WHITE) || f.l > 0.82 ? -1 : 1;
      const soft = fromLch({ l: light ? Math.min(base.l - 0.035, 0.95) : base.l + 0.09, c: Math.min(lch.c, light ? 0.035 : 0.05), h: lch.h });
      p[name] = fill;
      p[`on-${name}`] = on;
      p[`${name}-hover`] = fromLch({ ...f, l: f.l + away * 0.045 });
      p[`${name}-active`] = fromLch({ ...f, l: f.l + away * 0.085 });
      p[`${name}-soft`] = soft;
      p[`${name}-text`] = solve({ ...lch, l: light ? Math.min(lch.l, 0.6) : Math.max(lch.l, 0.68) }, [...beds, soft], text, mode);
      if (light && chosen && contrast(fill, background) < 3) notes.push(`${name} is pale: ${floor2(contrast(fill, background))}:1 against the page. It works as a fill with ${name === "primary" ? "--color-on-primary" : "--color-on-accent"} on it. Use ${name}-text for words, icons and lines.`);
      if (light && chosen && lch.c > 0.1 && hueGap(lch.h, 27) < 18) notes.push(`${name} is close to the danger red. Mark destructive actions with words, not colour alone.`);
    }
    p.focus = p["primary-text"]!;

    // Series: the brand first, then hues far from it and from each other, stepping lightness too so they differ in grey.
    const taken: Color[] = [];
    for (let i = 0; i < 6; i++) {
      let best: Color | undefined;
      for (let h = 0; h < 360; h += 10) {
        const at: Lch = i === 0 ? { ...b, c: Math.max(b.c, 0.05) } : { l: (light ? [0.55, 0.65, 0.45] : [0.72, 0.62, 0.82])[i % 3]!, c: 0.13, h };
        const c = solve(at, [surface], 3, mode);
        if (!best || Math.min(...taken.map((t) => distance(t, c))) > Math.min(...taken.map((t) => distance(t, best!)))) best = c;
        if (i === 0) break;
      }
      taken.push(best!);
      p[`chart-${i + 1}`] = best!;
    }

    colors[mode] = Object.fromEntries(Object.entries(p).map(([k, c]) => [k, toHex(c)]));
    const check = (pair: string, needs: number, fg: Color, on: Color[]): void => {
      const low = Math.min(...on.map((bg) => contrast(fg, bg)));
      const before = lows[mode].get(pair);
      lows[mode].set(pair, [needs, Math.min(before?.[1] ?? Infinity, low)]);
    };
    check("text on every surface", 7, ink, beds);
    check("muted text on every surface", text, muted, beds);
    check("field borders and focus ring", 3, p["border-strong"]!, beds);
    check("field borders and focus ring", 3, p.focus, beds);
    for (const [name] of fills) {
      check("labels on fills, with hover and active", text, p[`on-${name}`]!, [p[name]!, p[`${name}-hover`]!, p[`${name}-active`]!]);
      check("coloured text on surfaces and its tint", text, p[`${name}-text`]!, [...beds, p[`${name}-soft`]!]);
    }
    for (const c of taken) check("chart colours on a card", 3, c, [surface]);
  }

  const checks = [...lows.light].map(([pair, [needs, low]]) => ({ pair, needs, light: floor2(low), dark: floor2(lows.dark.get(pair)![1]) }));
  for (const c of checks) if (Math.min(c.light, c.dark) < c.needs) notes.push(`${c.pair} reaches only ${Math.min(c.light, c.dark)}:1. ${input.level === "aaa" ? "That fill can't carry AAA text; darken or lighten it." : "Pick a different fill."}`);
  return { colors, checks, notes };
}

/** Everything that isn't colour, as custom properties. */
function scales(input: ThemeInput): [string, string][] {
  const [base, ratio] = input.type;
  const rem = (px: number): string => `${+(px / 16).toFixed(4)}rem`;
  const sizes: [string, number, number][] = [["xs", -2, 1.4], ["sm", -1, 1.45], ["base", 0, 1.55], ["lg", 1, 1.45], ["xl", 2, 1.3], ["2xl", 3, 1.2], ["3xl", 4, 1.12], ["4xl", 5, 1.05]];
  const stack = (family: string | undefined): string | undefined => family && `"${family}", ${/serif|slab|garamond|playfair|fraunces|lora|merriweather|newsreader|bodoni|caslon/i.test(family) && !/sans/i.test(family) ? "ui-serif, Georgia, serif" : /mono|code/i.test(family) ? "ui-monospace, monospace" : "ui-sans-serif, system-ui, sans-serif"}`;
  const out: [string, string][] = [];
  const [heading, body] = [stack(input.heading ?? input.body), stack(input.body)];
  if (heading) out.push(["font-heading", heading]);
  if (body) out.push(["font-body", body]);
  for (const [name, step, leading] of sizes) {
    // Small steps shrink more gently, and stop at 12px.
    const px = step < 0 ? Math.max(12, base * (1 + step * 0.125)) : base * ratio ** step;
    // Display sizes shrink on a phone instead of overflowing it.
    const fluid = px > 36 ? `clamp(${rem(Math.max(30, px * 0.62))}, ${rem(px * 0.45)} + ${(px / 25).toFixed(2)}vw, ${rem(px)})` : rem(Math.round(px));
    out.push([`text-${name}`, fluid], [`leading-${name}`, String(leading)]);
  }
  for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]) out.push([`space-${n}`, rem(n * input.space)]);
  const r = input.radius;
  for (const [name, px] of [["sm", r / 2], ["md", r], ["lg", r * 1.5], ["xl", r * 2.5]] as const) out.push([`radius-${name}`, `${+px.toFixed(1)}px`]);
  out.push(["radius-full", "999px"]);
  return out;
}

const SHADOW: Record<Mode, [string, string][]> = {
  light: [["shadow-sm", "0 1px 2px rgb(0 0 0 / 0.07)"], ["shadow-md", "0 2px 4px rgb(0 0 0 / 0.05), 0 8px 20px rgb(0 0 0 / 0.08)"]],
  dark: [["shadow-sm", "0 1px 2px rgb(0 0 0 / 0.5)"], ["shadow-md", "0 2px 4px rgb(0 0 0 / 0.4), 0 8px 24px rgb(0 0 0 / 0.45)"]],
};

export type Format = "css" | "tailwind" | "shadcn" | "json";
export const FORMATS: Format[] = ["css", "tailwind", "shadcn", "json"];

/** shadcn's names for the same roles. */
const SHADCN: [string, string][] = [
  ["background", "background"], ["foreground", "text"], ["card", "surface"], ["card-foreground", "text"], ["popover", "surface-raised"], ["popover-foreground", "text"],
  ["primary", "primary"], ["primary-foreground", "on-primary"], ["secondary", "surface-sunken"], ["secondary-foreground", "text"], ["muted", "surface-sunken"], ["muted-foreground", "text-muted"],
  ["accent", "primary-soft"], ["accent-foreground", "primary-text"], ["destructive", "danger"], ["destructive-foreground", "on-danger"], ["border", "border"], ["input", "border-strong"], ["ring", "focus"],
  ["chart-1", "chart-1"], ["chart-2", "chart-2"], ["chart-3", "chart-3"], ["chart-4", "chart-4"], ["chart-5", "chart-5"],
  ["sidebar", "surface-sunken"], ["sidebar-foreground", "text"], ["sidebar-primary", "primary"], ["sidebar-primary-foreground", "on-primary"], ["sidebar-accent", "primary-soft"], ["sidebar-accent-foreground", "primary-text"], ["sidebar-border", "border"], ["sidebar-ring", "focus"],
];

const block = (selector: string, lines: [string, string][], indent = ""): string => `${indent}${selector} {\n${lines.map(([k, v]) => `${indent}  --${k}: ${v};`).join("\n")}\n${indent}}`;

export function formatTheme(theme: Theme, input: ThemeInput, format: Format): string {
  if (format === "json") {
    const group = (mode: Mode): object => Object.fromEntries(Object.entries(theme.colors[mode]).map(([k, v]) => [k, { $type: "color", $value: v }]));
    return `${JSON.stringify({ color: { light: group("light"), dark: group("dark") }, scale: Object.fromEntries(scales(input).map(([k, v]) => [k, { $value: v }])) }, null, 2)}\n`;
  }
  if (format === "shadcn") {
    const vars = (mode: Mode): [string, string][] => SHADCN.map(([name, role]) => [name, theme.colors[mode][role]!]);
    return `${block(":root", [["radius", `${input.radius}px`], ...vars("light")])}\n\n${block(".dark", vars("dark"))}\n`;
  }
  const vars = (mode: Mode): [string, string][] => [...Object.entries(theme.colors[mode]).map(([k, v]): [string, string] => [`color-${k}`, v]), ...SHADOW[mode]];
  const dark = vars("dark");
  const css = [
    block(":root", [["color-scheme", "light"], ...vars("light"), ...scales(input)]).replace("--color-scheme", "color-scheme"),
    `@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', [["color-scheme", "dark"], ...dark], "  ").replace("--color-scheme", "color-scheme")}\n}`,
    block('[data-theme="dark"]', [["color-scheme", "dark"], ...dark]).replace("--color-scheme", "color-scheme"),
  ].join("\n\n");
  if (format === "css") return `${css}\n`;
  // Tailwind 4 makes a utility of each name here. Inline, so each follows the mode.
  const names = [...Object.keys(theme.colors.light).map((k) => `color-${k}`), ...scales(input).map(([k]) => k).filter((k) => /^(font|radius|text)-/.test(k)), "shadow-sm", "shadow-md"];
  return `${css.replace(/--(?=(?:font|radius|text|shadow|color)-)/g, "--t-")}\n\n${block("@theme inline", names.map((n) => [n, `var(--t-${n})`]))}\n`;
}

export function reportTheme(theme: Theme): string {
  const width = Math.max(...theme.checks.map((c) => c.pair.length));
  return [
    "Lowest contrast".padEnd(width) + "  needs  light   dark",
    ...theme.checks.map((c) => `${c.pair.padEnd(width)}  ${String(c.needs).padEnd(5)}  ${c.light.toFixed(2).padStart(5)}  ${c.dark.toFixed(2).padStart(5)}`),
    ...theme.notes.map((n) => `Note: ${n}`),
  ].join("\n");
}
