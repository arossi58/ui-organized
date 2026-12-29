import { basename } from "node:path";
import { contrast, parseColor } from "./color.js";
import { parseCss, type Decl } from "./css.js";
import { NATIVE, STYLE, type SourceFile } from "./files.js";
import { attr, hasAttr, hasSpread, isClickable, readTags, visibleText, type Tag } from "./markup.js";
import type { Profile } from "./profile.js";
import { nearest, resolveColor, roleOf, rootConditions, similarNames, toPx, type Role } from "./tokens.js";

export type Severity = "high" | "medium" | "low";

export interface Rule {
  id: string;
  severity: Severity;
  /** The skill that explains the fix. */
  skill: string;
  /** What's wrong and what to do, in a sentence or two. */
  message: string;
  /** The instruction this becomes when a project keeps breaking it. */
  guidance: string;
}

export interface Finding {
  rule: string;
  path: string;
  line: number;
  offset: number;
  /** What exactly was found, and the replacement when one is known. */
  detail: string;
  /** The offending literal, so repeats of one value can be counted together. */
  value?: string;
}

export const RULES: Rule[] = [
  // Accessibility
  { id: "clickable-element", severity: "high", skill: "ui-accessibility", message: "Handles clicks or taps but keyboards and screen readers can't reach it. Use a button, a link if it navigates, or a toggle if it switches.", guidance: "Use the system's button or link for anything clickable. Never put a click handler on a div or span." },
  { id: "unnamed-control", severity: "high", skill: "ui-accessibility", message: "Icon-only control with no accessible name. Name the action: aria-label on the web, accessibilityLabel, contentDescription or tooltip in native code.", guidance: "Give every icon-only control an aria-label naming its action (\"Delete invoice\"), not its icon." },
  { id: "unregistered-icon", severity: "high", skill: "ui-components", message: "This icon was never registered, so nothing is drawn. Import it from the icon library and add it to registerIcons.", guidance: "Register every icon you name: import it from the icon library and add it to the registerIcons call at the app's entry." },
  { id: "image-alt", severity: "high", skill: "ui-accessibility", message: "Image without alt. Describe it, or use alt=\"\" when it's decorative.", guidance: "Set alt on every image: a description, or an empty string when it's decorative." },
  { id: "low-contrast", severity: "high", skill: "ui-accessibility", message: "Text and background fail WCAG AA (4.5:1, or 3:1 for text from 24px, or 18.7px bold) in at least one mode.", guidance: "Check every new text and background pair in every mode before using it. Pair a background token with the text token made for it." },
  { id: "focus-hidden", severity: "high", skill: "ui-accessibility", message: "Removes the focus outline with no visible replacement. Style :focus-visible instead.", guidance: "Never remove a focus outline without a :focus-visible style that replaces it." },
  { id: "zoom-blocked", severity: "high", skill: "ui-accessibility", message: "The viewport stops people zooming. Drop maximum-scale and user-scalable.", guidance: "Never limit zoom in the viewport meta tag." },
  { id: "unlabelled-field", severity: "high", skill: "ui-accessibility", message: "Field with no label. A placeholder disappears on typing and isn't a name.", guidance: "Give every field a visible label. A placeholder is an example, never the label." },
  { id: "positive-tabindex", severity: "medium", skill: "ui-accessibility", message: "A positive tabindex reorders focus for the whole page. Use 0 or -1, and fix the DOM order.", guidance: "Only use tabindex 0 or -1. Fix focus order by fixing DOM order." },
  { id: "small-target", severity: "medium", skill: "ui-platforms", message: "Control smaller than 24px, WCAG 2.2's minimum target. Aim for 44px on touch.", guidance: "Make touch targets at least 44px, and never under 24px. Grow the hit area with padding if the icon must stay small." },
  { id: "redundant-name", severity: "low", skill: "ui-accessibility", message: "Screen readers already say what kind of thing it is, so this is heard twice. Name the action or the content only.", guidance: "Never put the words button or icon in an accessible name." },
  // Foundations
  { id: "raw-color", severity: "medium", skill: "ui-foundations", message: "Hardcoded colour: it won't follow the theme or its modes.", guidance: "Never hardcode a colour. Use a semantic token chosen for its role, so every theme and mode works." },
  { id: "raw-size", severity: "low", skill: "ui-foundations", message: "Hardcoded spacing, radius or type size where the project has tokens.", guidance: "Use the spacing, radius and type tokens. If no step fits, question the design before adding a value." },
  { id: "unknown-token", severity: "high", skill: "ui-foundations", message: "This custom property isn't defined anywhere, so the declaration does nothing.", guidance: "Check that a token exists before using it. An undefined custom property fails silently." },
  { id: "palette-class", severity: "medium", skill: "ui-foundations", message: "Raw palette utility: it won't change with the theme. Use the semantic class.", guidance: "Use semantic colour utilities (bg-background, text-muted-foreground), never raw palette steps such as gray-500." },
  { id: "arbitrary-value", severity: "low", skill: "ui-foundations", message: "Arbitrary Tailwind value that bypasses the scale.", guidance: "Don't use arbitrary Tailwind values for colour, spacing or type. Use a step on the scale." },
  { id: "tiny-text", severity: "medium", skill: "ui-foundations", message: "Text under 12px is hard to read on any screen.", guidance: "Keep text at 12px or larger, and body text at 14px or larger." },
  // Components
  { id: "native-control", severity: "medium", skill: "ui-components", message: "Hand-built control where the design system has a component.", guidance: "Use the design system's component instead of a raw HTML control." },
  { id: "mixed-systems", severity: "medium", skill: "ui-components", message: "Imports a second component library beside the project's design system.", guidance: "Build from one component library. Don't import UI components from another." },
  { id: "important", severity: "low", skill: "ui-components", message: "!important usually means a component is being overridden from outside. Use its props or tokens.", guidance: "Don't override a component with !important. Use its props, or set the tokens it reads." },
  { id: "emoji-icon", severity: "medium", skill: "ui-foundations", message: "An emoji as an icon looks different on every system, ignores the theme and is read aloud. Use the icon library.", guidance: "Never use emoji as icons. Use the project's icon library." },
  // Layout
  { id: "magic-z-index", severity: "low", skill: "ui-layout", message: "Arbitrary z-index. Use the system's layer scale, or isolate the stacking context.", guidance: "Use the layer scale for z-index. Never invent a large number." },
  { id: "fixed-width", severity: "medium", skill: "ui-layout", message: "Fixed width wider than a phone, so it scrolls sideways. Use max-width with width: 100%.", guidance: "Size containers with max-width, never a fixed width over 320px." },
  { id: "viewport-height", severity: "low", skill: "ui-layout", message: "100vh is taller than the visible screen in mobile browsers. Use 100dvh or 100svh.", guidance: "Use dvh or svh rather than vh for full-height layouts." },
  { id: "physical-direction", severity: "low", skill: "ui-layout", message: "Physical left/right in a project that supports RTL. Use the logical property.", guidance: "Use logical properties (margin-inline-start, inset-inline-end) so layouts mirror in RTL." },
  // Motion
  { id: "transition-all", severity: "low", skill: "ui-motion", message: "transition: all animates properties nobody chose. Name them.", guidance: "Name the properties in every transition. Never use transition: all." },
  { id: "layout-animation", severity: "medium", skill: "ui-motion", message: "Animates layout on every frame. Use transform or opacity.", guidance: "Animate transform and opacity only, not size or position." },
  { id: "slow-motion", severity: "low", skill: "ui-motion", message: "Interface transition over 500ms feels like waiting.", guidance: "Keep interface transitions between 100 and 300ms." },
  { id: "no-reduced-motion", severity: "medium", skill: "ui-motion", message: "The project moves things and never checks prefers-reduced-motion.", guidance: "Respect prefers-reduced-motion for anything that moves, scales or parallaxes." },
  { id: "motion-leak", severity: "medium", skill: "ui-motion", message: "An animation that starts with the component and is never undone. It piles up on every visit and runs on elements that have gone.", guidance: "Undo every scripted animation when its component goes: useGSAP, or context.revert() in the cleanup." },
  { id: "scroll-motion", severity: "medium", skill: "ui-motion", message: "Movement driven by scroll or wheel events runs behind the scroll and stutters. Use animation-timeline, an IntersectionObserver or the library's scroll trigger, and leave the wheel alone.", guidance: "Drive scroll effects with animation-timeline or an IntersectionObserver, never a scroll handler, and never take over the wheel." },
  { id: "debug-markers", severity: "medium", skill: "ui-motion", message: "Animation debugging tools left on. Visitors see them.", guidance: "Remove ScrollTrigger markers and GSDevTools before shipping." },
  // Content
  { id: "vague-label", severity: "low", skill: "ui-content", message: "The label doesn't say what happens. Name the outcome.", guidance: "Label actions with a verb and its object (\"Save changes\"), never OK, Yes or Submit." },
  { id: "placeholder-copy", severity: "medium", skill: "ui-content", message: "Placeholder text left in the interface.", guidance: "Never leave placeholder copy in a shipped screen." },
  // Native platforms
  { id: "fixed-type", severity: "medium", skill: "ui-platforms", message: "Fixed font size ignores the reader's text-size setting. Use a text style.", guidance: "Use platform text styles, so type scales with the reader's setting." },
  { id: "plain-password", severity: "high", skill: "ui-platforms", message: "A password typed where anyone can read it, and no password manager can fill it. Use the platform's secure field.", guidance: "Use the platform's secure field for passwords." },
  { id: "store-button", severity: "high", skill: "ui-platforms", message: "Apple allows only its own Apple Pay and Sign in with Apple buttons, and never greyed out. App review can reject this.", guidance: "Use PayWithApplePayButton and SignInWithAppleButton as they come, and never disable them." },
  { id: "back-ignored", severity: "high", skill: "ui-platforms", message: "Android 16 doesn't call onBackPressed or allow this for apps that target it. Use BackHandler or PredictiveBackHandler.", guidance: "Handle back with BackHandler or PredictiveBackHandler, never onBackPressed." },
  { id: "fixed-screen", severity: "medium", skill: "ui-platforms", message: "Assumes one screen shape. It breaks in split view, on foldables and tablets, and Android ignores the lock from 600dp up.", guidance: "Lay out from the window's own size class. Never lock the orientation or read the size of the screen." },
  { id: "system-bars", severity: "medium", skill: "ui-platforms", message: "Fights the system's bars. Let content run under them and let the system draw their background.", guidance: "Leave the navigation, tab and status bars to the system, and inset the content." },
  { id: "color-role", severity: "medium", skill: "ui-foundations", message: "A container colour used for text or an icon. Use the role made for content on it, such as onPrimaryContainer.", guidance: "Colour text and icons with an on-role. Container roles are only ever behind something." },
  { id: "outdated-native", severity: "low", skill: "ui-platforms", message: "Material no longer recommends this one. Use its replacement for new work.", guidance: "Build new Android screens from androidx.compose.material3 and the components Material 3 currently recommends." },
];

export const RULE = new Map(RULES.map((r) => [r.id, r]));

const COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab)\([^()]*\)/gi;
/** Files whose job is to define values. A hex in one is the token, not a bypass of it. */
export const DEFINES = /(theme|tokens?|palette|colou?rs?|variables|primitives|design-system)[\w.-]*\.(\w+)$|(^|\/)(theme|themes|tokens?)\//i;
const PALETTE_CLASS = /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border|ring|fill|stroke|from|via|to|outline|divide|accent|caret|decoration|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)(?![\w-])/g;
const ARBITRARY = /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border|p[xytrblse]?|m[xytrblse]?|gap|space-[xy]|rounded|leading|tracking)-\[(?:#[0-9a-f]{3,8}|\d*\.?\d+(?:px|rem))\]/gi;
const JS_STYLE_PROP = /(?<![\w$.-])["']?(color|backgroundColor|background|borderColor|border|outline|boxShadow|fill|stroke|padding(?:Top|Bottom|Left|Right|Inline|Block|Horizontal|Vertical)?|margin(?:Top|Bottom|Left|Right|Inline|Block|Horizontal|Vertical)?|gap|rowGap|columnGap|borderRadius|fontSize|zIndex|transition|width|height|minHeight)["']?\s*:\s*(?:(["'`])((?:(?!\2)[^\n\\$])*)\2|(\d+(?:\.\d+)?)(?=\s*[,}\n]))/g;
/** `--ark-`, `--tw-` and friends are set by libraries at run time. */
const RUNTIME = /^--(tw|radix|reka|bits|ark|mat|mdc|mui|chakra|ant|swiper|un|sb|vp|shiki|docsearch|ion|v)-/;

const CONTROL: Record<string, string[]> = {
  button: ["Button", "UioButton"],
  select: ["Select", "NativeSelect"],
  textarea: ["TextArea", "Textarea"],
  dialog: ["Dialog", "Modal"],
  progress: ["Progress", "ProgressBar"],
  input: ["Input", "TextField", "TextInput"],
};
const OTHER_UI = /^(@mui\/material|antd|@chakra-ui\/react|@mantine\/core|react-bootstrap|@radix-ui\/themes|@fluentui\/react-components|@shopify\/polaris|@headlessui\/react|semantic-ui-react|primereact|vuetify|element-plus|naive-ui|flowbite-svelte|@skeletonlabs\/skeleton[\w-]*|@angular\/material)(?:\/|$)/;

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export interface Context {
  profile: Profile;
  /** Whether tokens of each kind exist, so a rule never asks for what isn't there. */
  has: { color: boolean; space: boolean; radius: boolean; fontSize: boolean; layer: boolean };
  /** Colours a semantic Tailwind class exists for. */
  semanticClasses: boolean;
  /** Element name → the component that should be used. */
  controls: Map<string, string>;
  /** UI Organized draws only icons that were registered. Undefined when the list can't be known. */
  icons: Set<string> | undefined;
}

/** One key for every spelling: `ChevronDown`, `IconChevronDown`, `lucideChevronDown`, `chevron-down`. */
const iconKey = (name: string): string => name.replace(/^(?:lucide|tabler|hero|Icon)(?=[A-Z0-9])/, "").replace(/(?<=.)Solid$/, "").replace(/(?<=.)Icon$/, "").replace(/[^a-z0-9]/gi, "").toLowerCase();

function registeredIcons(profile: Profile): Set<string> | undefined {
  if (!profile.systems.some((s) => s.id === "ui-organized")) return undefined;
  const icons = new Set<string>();
  for (const f of profile.files) {
    // Another way in: a whole set of the project's own.
    if (/\bregisterIconSet\(/.test(f.text)) return undefined;
    for (const m of f.text.matchAll(/\bregisterIcons\(\s*(?:\{([^{}]*)\})?/g)) {
      // A spread or a variable: anything could be in there.
      if (m[1] === undefined || m[1].includes("...") || m[1].includes("[")) return undefined;
      for (const entry of m[1].split(",")) {
        const key = entry.split(":")[0]!.trim().replace(/^["']|["']$/g, "");
        if (key) icons.add(iconKey(key));
      }
    }
  }
  return icons.size ? icons : undefined;
}

export function buildContext(profile: Profile): Context {
  const names = [...profile.tokens.tokens.keys()];
  const count = (re: RegExp): number => names.filter((n) => re.test(n)).length;
  const controls = new Map<string, string>();
  const packaged = profile.systems.find((s) => s.id !== "shadcn" && s.id !== "daisyui" && s.id !== "bootstrap");
  for (const [element, components] of Object.entries(CONTROL)) {
    const local = components.find((c) => profile.components.has(c));
    if (packaged) controls.set(element, `${components[0]} from ${packaged.label.replace(/^.*\(|\)$/g, "")}`);
    else if (local) controls.set(element, `${local} (${profile.components.get(local)![0]})`);
  }
  // Every library has inputs, but no component replaces every input type.
  return {
    profile,
    has: {
      // A theme held in JavaScript (MUI, React Native) has no CSS tokens to suggest,
      // but a hardcoded colour bypasses it all the same.
      color:
        profile.systems.length > 0 ||
        profile.platforms.includes("React Native") ||
        names.some((n) => profile.tokens.modes.some((m) => resolveColor(profile.tokens, `var(${n})`, m.active))),
      space: count(/spac(e|ing)|gap/) >= 3,
      radius: count(/radius|rounded/) >= 2,
      fontSize: count(/(font|type|text)-size|^--text-/) >= 3,
      layer: count(/z-index|layer|^--z-/) >= 2,
    },
    semanticClasses: count(/^--(color-)?(background|foreground|primary|muted|surface|content|border)/) >= 3 || names.length >= 10,
    controls,
    icons: registeredIcons(profile),
  };
}

/** Every finding in one file. `// design-ignore <rule>` on the line, or alone on the one before, silences it. */
export function checkFile(file: SourceFile, ctx: Context): Finding[] {
  const found: Finding[] = [];
  const add = (rule: string, offset: number, detail: string, value?: string): void => {
    found.push({ rule, path: file.path, line: file.line(offset), offset, detail, ...(value ? { value } : {}) });
  };

  if (NATIVE.has(file.ext)) checkNative(file, add);
  else {
    checkStyles(file, ctx, add);
    if (!STYLE.has(file.ext)) checkMarkup(file, ctx, add);
  }
  if (!found.length) return found;
  const lines = file.raw.split("\n");
  // A comment after code is about that code, so it says nothing of the line below.
  const above = (l?: string): string | undefined => (l && /^\s*(?:\{?\s*\/\*|\/\/|\*|<!--)/.test(l) ? l : undefined);
  const ignored = (f: Finding): boolean =>
    [lines[f.line - 1], above(lines[f.line - 2])].some((l) => {
      const m = l && /design-ignore(?:[ \t]+([a-z-]+(?:,\s*[a-z-]+)*))?/.exec(l);
      return m ? !m[1] || m[1].split(/,\s*/).includes(f.rule) : false;
    });
  return found.filter((f) => !ignored(f));
}

type Add = (rule: string, offset: number, detail: string, value?: string) => void;

interface StyleDecl extends Decl {
  /** From a stylesheet, where selectors mean something, rather than a JS object. */
  sheet: boolean;
}

function styleDecls(file: SourceFile): StyleDecl[] {
  if (STYLE.has(file.ext)) return parseCss(file.text).map((d) => ({ ...d, sheet: true }));
  const out: StyleDecl[] = [];
  const embed = (css: string, base: number, sheet = true): void => {
    for (const d of parseCss(css.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length)), base)) out.push({ ...d, sheet });
  };
  for (const m of file.text.matchAll(/(<style[^>]*>)([\s\S]*?)<\/style>/g)) {
    // JSX's `<style>{`…`}</style>` holds an expression, not CSS.
    if (!m[2]!.trimStart().startsWith("{")) embed(m[2]!, m.index + m[1]!.length);
  }
  for (const m of file.text.matchAll(/(?:\bstyled(?:\.\w+|\([^)]*\))(?:\.attrs\([^`]*\))?(?:<[^`]*>)?|\bcss|\bkeyframes|\bcreateGlobalStyle|\bstyles:\s*\[?\s*)`([^`]*)`/g)) {
    embed(m[1]!, m.index + m[0].length - m[1]!.length - 1);
  }
  for (const m of file.text.matchAll(/(?<![\w:.[-])style=(["'])([^"']*)\1/g)) embed(m[2]!, m.index + 7, false);
  for (const m of file.text.matchAll(JS_STYLE_PROP)) {
    const number = m[4];
    // `{ width: 400 }` is as likely a chart or a video as a style, so a bare
    // number only counts for props that can't mean anything else.
    if (number !== undefined && !/^(padding|margin|borderRadius|fontSize|zIndex)/.test(m[1]!)) continue;
    // And a bare `color: "red"` may be a component's prop table. Only inside a
    // style object, a StyleSheet or a sx prop is it certainly CSS.
    if (!inStyleObject(file.text, m.index)) continue;
    const value = number === undefined ? m[3]! : m[1] === "zIndex" ? number : `${number}px`;
    const block = file.text.lastIndexOf("{", m.index);
    out.push({ prop: kebab(m[1]!).replace(/-(horizontal|vertical)$/, ""), value, offset: m.index, scope: [], block: -block, sheet: false });
  }
  return out;
}

function inStyleObject(text: string, at: number): boolean {
  const before = text.slice(Math.max(0, at - 1500), at);
  let depth = 0;
  for (let i = before.length - 1; i >= 0; i--) {
    if (before[i] === "}") depth++;
    else if (before[i] === "{" && depth-- === 0) {
      const lead = before.slice(Math.max(0, i - 60), i);
      if (/(style|sx|css|styles?)\s*[=:]\s*\{?\s*$|StyleSheet\.create\(\s*$|:\s*(React\.)?CSSProperties\s*=\s*$|\bstyled?\w*\(\s*$|\bcss\(\s*$/i.test(lead)) return true;
      depth = 0;
    }
  }
  return false;
}

/** The colour behind everything. */
const PAGE = /(?:surface|background|bg)-(?:base|page|canvas|default)$|^--(?:color-)?(?:background|bg|canvas)$/;

function checkStyles(file: SourceFile, ctx: Context, add: Add): void {
  const { tokens } = ctx.profile;
  const decls = styleDecls(file);
  const defines = DEFINES.test(file.path);
  const focusStyled = /:focus-visible|:focus-within|:focus(?![\w-])[^{]*\{[^}]*(box-shadow|border|background|outline:\s*(?!none|0))/.test(file.text);
  const blocks = new Map<number, StyleDecl[]>();

  for (const d of decls) {
    blocks.set(d.block, [...(blocks.get(d.block) ?? []), d]);
    const variable = d.prop.startsWith("--") || d.prop.startsWith("$");
    const role = roleOf(d.prop);

    if (!variable && !defines && ctx.has.color && !/url\(/.test(d.value)) {
      for (const m of d.value.matchAll(COLOR)) {
        // The fallback in `var(--x, #fff)` is unreachable when the token exists.
        if (new RegExp(`var\\([^)]*,[^)]*$`).test(d.value.slice(0, m.index))) continue;
        const colour = parseColor(m[0]);
        // Translucent black and white are shadows and scrims, which few systems tokenise.
        if (!colour || colour.a === 0 || (colour.a < 1 && colour.r === colour.g && colour.g === colour.b)) continue;
        const use: Role = role === "text" || role === "surface" || role === "border" ? role : "color";
        // A row that turns the page's own colour on hover looks like nothing happened.
        const hover = use === "surface" && /:hover|:active|highlighted/.test(d.scope.at(-1) ?? "");
        const best = nearest(tokens, m[0], use, 6).filter((t) => !(hover && PAGE.test(t.name))).slice(0, 2);
        add("raw-color", d.offset, `${d.prop}: ${m[0]}${suggest(best)}`, `${use} ${m[0].toLowerCase()}`);
      }
    }
    if (!variable && role && ((role === "space" && ctx.has.space) || (role === "radius" && ctx.has.radius) || (role === "font-size" && ctx.has.fontSize)) && !defines) {
      const values = d.value.split(/\s+/).filter((v) => (toPx(v) ?? 0) > 2);
      if (values.length && !/calc|var|clamp|min|max/.test(d.value)) {
        const best = [...new Set(values)].map((v) => `${v}${suggest(nearest(tokens, v, role, 1))}`);
        // 9999px is how a pill is written, and most systems have a token for it.
        add("raw-size", d.offset, `${d.prop}: ${best.join(", ")}`, `${role} ${[...new Set(values)].join(" ")}`);
      }
    }
    for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
      const name = m[1]!;
      if (m[2] || tokens.known.has(name) || tokens.unresolved.length || RUNTIME.test(name)) continue;
      // Only a name that looks like one of the system's own. Libraries set plenty
      // of others at run time, and this can't see those.
      const family = name.slice(0, name.indexOf("-", 2) + 1);
      if (family.length < 4 || [...tokens.tokens.keys()].filter((t) => t.startsWith(family)).length < 3) continue;
      const near = similarNames(tokens, name);
      add("unknown-token", d.offset, `${name}${near.length ? ` → ${near.join(" or ")}` : ""}`, name);
    }

    if (d.sheet && /!important/.test(d.value) && !d.scope.some((s) => /prefers-reduced-motion|@media print|\[hidden|forced-colors|sr-only|visually-hidden/.test(s))) add("important", d.offset, `${d.scope.at(-1) ?? ""} { ${d.prop} }`);
    if (d.prop === "font-size") {
      const px = toPx(d.value);
      if (px !== null && px > 0 && px < 12) add("tiny-text", d.offset, `font-size: ${d.value}`);
    }
    if (d.prop === "z-index" && Number(d.value) >= 10) add("magic-z-index", d.offset, `z-index: ${d.value}`, d.value);
    if (/^(min-)?height$/.test(d.prop) && d.value === "100vh" && !fallsBack(blocks.get(d.block)!, decls, d)) add("viewport-height", d.offset, `${d.prop}: 100vh`);
    if (/^(min-)?width$/.test(d.prop) && d.sheet && (toPx(d.value) ?? 0) > 400 && !d.scope.some((s) => /@media|@container/.test(s)) && !/::?(before|after)/.test(d.scope.at(-1) ?? "") && !decls.some((o) => o.block === d.block && (o.prop === "max-width" || (o.prop === "position" && /absolute|fixed/.test(o.value))))) add("fixed-width", d.offset, `${d.scope.at(-1) ?? ""} { ${d.prop}: ${d.value} }`);
    if (ctx.profile.rtl && d.sheet && /^(margin|padding|border)-(left|right)(-|$)|^(left|right)$/.test(d.prop) && d.value !== "0" && d.value !== "auto" && d.value !== "50%") add("physical-direction", d.offset, `${d.prop} → ${logical(d.prop)}`);
    if (/^(outline|outline-style)$/.test(d.prop) && /^(none|0)\b/.test(d.value) && d.sheet && !focusStyled && !d.scope.some((s) => /:not\(:focus-visible\)|\[tabindex="?-1/.test(s))) add("focus-hidden", d.offset, `${d.scope.at(-1) ?? ""} { outline: ${d.value} }`);
    if (/^transition(-property)?$/.test(d.prop)) {
      if (/(^|,\s*)all\b/.test(d.value)) add("transition-all", d.offset, `transition: ${d.value}`);
      const layout = /(?:^|,\s*)(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*|max-height)\b/.exec(d.value);
      if (layout) add("layout-animation", d.offset, `transitions ${layout[1]}`);
    }
    if (/^transition(-duration)?$/.test(d.prop)) {
      const longest = Math.max(0, ...d.value.split(",").map((part) => ms(/(?<![\w-])\d*\.?\d+m?s\b/.exec(part)?.[0])));
      // Past 5s it's a trick (holding off an autofill colour) or an ambient loop.
      if (longest > 500 && longest <= 5000) add("slow-motion", d.offset, `${longest}ms`);
    }
  }

  checkHoverWins(blocks.values(), ctx, add);
  for (const block of blocks.values()) {
    const sheet = block[0]!;
    if (!sheet.sheet) continue;
    const selector = sheet.scope.filter((s) => !s.startsWith("@")).at(-1) ?? "";
    checkContrast(block, selector, ctx, add);
    if (/(^|[\s._-])(btn|button|icon-?button|close|toggle|thumb)\b/i.test(selector) && !/icon$|svg|::|slider|scroll|switch|thumb/i.test(selector)) {
      const sizes = ["width", "height"].map((p) => block.find((d) => d.prop === p)).map((d) => (d ? toPx(d.value) : null));
      const growsHitArea = block.some((d) => /^(padding|min-(width|height))/.test(d.prop)) || new RegExp(`${escape(selector)}::?(before|after)`).test(file.text);
      if (sizes.every((s) => s !== null && s > 0 && s < 24) && !growsHitArea) add("small-target", sheet.offset, `${selector} is ${sizes.join("×")}px`);
    }
  }
}

/** `height: 100vh; height: 100dvh`: the vh is the fallback for older browsers. */
const fallsBack = (_: StyleDecl[], all: StyleDecl[], d: StyleDecl): boolean =>
  all.some((o) => o.block === d.block && o.prop === d.prop && /[dsl]vh/.test(o.value));

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const logical = (prop: string): string =>
  /^(left|right)$/.test(prop) ? `inset-inline-${prop === "left" ? "start" : "end"}` : prop.replace("-left", "-inline-start").replace("-right", "-inline-end");
const ms = (time: string | undefined): number => (!time ? 0 : time.endsWith("ms") ? parseFloat(time) : parseFloat(time) * 1000);
const suggest = (matches: { name: string; exact: boolean }[]): string =>
  matches.length ? ` → ${matches[0]!.exact ? "" : "near "}${matches.map((m) => m.name).join(" or ")}` : " (no close token)";

/** A rule that sets both text and background: the one case where the pair is certain. */
function checkContrast(block: StyleDecl[], selector: string, ctx: Context, add: Add): void {
  if (/disabled|inactive|placeholder|::selection|forced-colors/.test(`${selector} ${block[0]!.scope.join(" ")}`)) return;
  const last = (re: RegExp): StyleDecl | undefined => block.filter((d) => re.test(d.prop)).at(-1);
  const text = last(/^color$/);
  const surface = last(/^background(-color)?$/);
  if (!text || !surface) return;
  const scoped = rootConditions(block[0]!.scope.filter((s) => s.startsWith("@")));
  if (scoped === null && block[0]!.scope.some((s) => /^@media.*prefers-color-scheme/.test(s))) return;
  const large = block.some((d) => d.prop === "font-size" && (toPx(d.value) ?? 0) >= 24);
  const low = lowest(ctx, text.value, surface.value, large ? 3 : 4.5);
  if (low) add("low-contrast", text.offset, `${selector}: ${low}`);
}

/** The worst mode for a pair that fails in any. */
function lowest(ctx: Context, text: string, surface: string, needs: number): string | undefined {
  const { tokens } = ctx.profile;
  const fails: { mode: string; ratio: number }[] = [];
  for (const mode of tokens.modes) {
    const fg = resolveColor(tokens, text, mode.active);
    const bg = resolveColor(tokens, surface, mode.active);
    if (!fg || !bg || bg.a < 1 || fg.a === 0) continue;
    const ratio = contrast(fg, bg);
    if (ratio < needs) fails.push({ mode: mode.name, ratio });
  }
  const worst = fails.sort((a, b) => a.ratio - b.ratio)[0];
  return worst && `${worst.ratio.toFixed(2)}:1 in ${worst.mode}${fails.length > 1 ? ` and ${fails.length - 1} more mode(s)` : ""}`;
}

/**
 * `.button:hover` outranks `.button--danger`, so a variant without a hover of its own
 * keeps its text colour and loses its background. Nobody sees it until they point at it.
 */
function checkHoverWins(blocks: Iterable<StyleDecl[]>, ctx: Context, add: Add): void {
  const flat = [...blocks].filter((b) => b[0]!.sheet && b[0]!.scope.filter((s) => !/^@(layer|media \(hover)/.test(s)).length === 1).map((b) => ({ b, selectors: b[0]!.scope.at(-1)!.split(",").map((s) => s.trim()) }));
  const surfaceOf = (b: StyleDecl[]): string | undefined => b.filter((d) => /^background(-color)?$/.test(d.prop)).at(-1)?.value;
  const hovers = new Map(flat.flatMap(({ b, selectors }) => selectors.filter((s) => s.includes(":hover") && surfaceOf(b)).map((s) => [s, surfaceOf(b)!] as const)));
  for (const [selector, surface] of hovers) {
    const base = /^(\.[\w-]+):hover$/.exec(selector)?.[1];
    if (!base) continue;
    for (const { b, selectors } of flat) {
      const text = b.filter((d) => d.prop === "color").at(-1);
      const variant = selectors.find((s) => /^\.[\w-]+$/.test(s) && s.startsWith(`${base}--`));
      if (!variant || !text || !surfaceOf(b) || [...hovers.keys()].some((h) => h.includes(`${variant}:`))) continue;
      const low = lowest(ctx, text.value, surface, 4.5);
      if (low) add("low-contrast", text.offset, `${variant} on hover: ${low}, because ${selector} replaces its background`);
    }
  }
}

const VAGUE = /^(ok|okay|yes|no|submit|click here|here|read more|learn more|more|go|continue here|button)$/i;
/** A handler that only stops the event. */
const STOPS = /(?:onClick|onclick)=\{\s*\(?\s*\w*\s*\)?\s*=>\s*\{?\s*\w+\.stopPropagation\(\)\s*;?\s*\}?\s*\}|\(click\)="\$event\.stopPropagation\(\);?"|@click\.(?:stop|self)(?:=["']["'])?(?=\s|$)/;
const NO_LABEL_NEEDED = new Set(["hidden", "submit", "button", "reset", "image", "file"]);

/** Emoji and nothing else, apart from plain symbols such as ✓, ★ and ▶, which are drawn as text. */
const EMOJI = /^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:[\u200D\uFE0F\p{Emoji_Modifier}]|\p{Extended_Pictographic})*$/u;
/** "Add link" and "Upload image" name a thing to act on, so only the word for the control itself counts. */
const ROLE_WORD = /^(?!(?:add|insert|edit|remove|delete|choose|select|new)\s+\S+$).*\S\sbutton$/i;

function checkMarkup(file: SourceFile, ctx: Context, add: Add): void {
  for (const m of ctx.profile.styling.includes("Tailwind") ? file.text.matchAll(PALETTE_CLASS) : []) {
    if (ctx.semanticClasses) add("palette-class", m.index, m[0], m[0].replace(/^.*:/, ""));
  }
  for (const m of ctx.profile.styling.includes("Tailwind") ? file.text.matchAll(ARBITRARY) : []) add("arbitrary-value", m.index, m[0], m[0].replace(/^.*:/, ""));

  if (ctx.profile.systems.length) {
    const own = ctx.profile.systems[0]!;
    for (const m of file.text.matchAll(/from\s+["']([^"']+)["']/g)) {
      const lib = OTHER_UI.exec(m[1]!)?.[1];
      if (lib && !own.label.includes(lib)) add("mixed-systems", m.index, `${lib} beside ${own.label}`, lib);
    }
  }
  // Plain modules hold no markup, and their generics and comparisons look like tags.
  if ((file.ext === ".ts" || file.ext === ".js") && !/template:\s*`|<\/[a-z]/.test(file.text)) return;

  const tags = readTags(file.text);
  const self = basename(file.path, file.ext).toLowerCase();
  // A design system's own components are where the raw elements belong.
  const isPrimitive = /(^|\/)(ui|primitives|design-system)\//i.test(file.path);

  for (const tag of tags) {
    checkTag(tag, ctx, add);
    const component = ctx.controls.get(tag.name);
    if (!component || isPrimitive || self.includes(tag.name) || /\buio[A-Z]\w*/.test(tag.attrs)) continue;
    if (tag.name === "input" && !/^(text|email|password|search|number|tel|url)$/.test(attr(tag, "type") ?? (hasAttr(tag, "type") ? "" : "text"))) continue;
    if (hasAttr(tag, "hidden") || attr(tag, "aria-hidden") === "true") continue;
    add("native-control", tag.offset, `<${tag.name}> → ${component}`, tag.name);
  }
  for (const m of file.text.matchAll(/\blorem ipsum\b/gi)) add("placeholder-copy", m.index, m[0]);
  for (const m of file.text.matchAll(STARTER)) add("placeholder-copy", m.index, `the starter's own ${/title/i.test(m[0]) ? "title" : "description"}: ${m[1] ?? m[2]}`);
  checkScripted(file, add);
  for (const m of file.text.matchAll(/\bicon["']?\s*[:=]\s*\{?\s*["'`]([^"'`\n]{1,16})["'`]/g)) if (EMOJI.test(m[1]!)) add("emoji-icon", m.index, m[1]!);
}

/** What a project generator writes in the page's head, which then shows in tabs, search results and shared links. */
const STARTER = /<title>\s*(Vite App|Vite \+ \w+(?: \+ TS)?|React App|Create Next App|Svelte app|Document|Untitled)\s*<\/title>|\b(?:title|description)["']?\s*:\s*["'](Create Next App|Generated by create next app)["']/gi;

/** From the bracket at `open` to the one that closes it. */
function enclosed(text: string, open: number): string {
  const close = text[open] === "{" ? "}" : ")";
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === text[open]) depth++;
    else if (text[i] === close && --depth === 0) return text.slice(open, i + 1);
  }
  return text.slice(open);
}

/** Animation run from script, where a stylesheet can't show it. */
function checkScripted(file: SourceFile, add: Add): void {
  const { text } = file;
  if (/\bgsap\b|\bScrollTrigger\b/.test(text)) {
    for (const m of text.matchAll(/\bmarkers\s*:\s*true\b|\bGSDevTools\.create\b/g)) add("debug-markers", m.index, m[0]);
    for (const m of text.matchAll(/\.(?:to|from|fromTo)\s*(?=\()/g)) {
      const prop = /[{,]\s*(width|height|top|left|right|bottom|margin\w*|padding\w*)\s*:/.exec(enclosed(text, m.index + m[0].length));
      if (prop) add("layout-animation", m.index, `animates ${prop[1]}`);
    }
  }
  if (!/\buseGSAP\b|\.(?:revert|kill|destroy)\(|\bkillTweensOf\b/.test(text))
    for (const m of text.matchAll(/\b(?:useEffect|useLayoutEffect|onMounted|onMount|ngAfterViewInit|afterNextRender)\s*(?=\()/g)) {
      let open = m.index + m[0].length;
      if (m[0].startsWith("ng")) open = text.indexOf("{", open);
      const started = /\bgsap\.(?:to|from|fromTo|timeline|context|matchMedia)\b|\bScrollTrigger\.(?:create|batch)\b|\bSplitText\.create\b|\bnew (?:SplitText|Lenis)\b/.exec(open < 0 ? "" : enclosed(text, open));
      if (started) add("motion-leak", open + started.index, started[0]);
    }
  for (const m of text.matchAll(/(\b[\w.]+)?\.?\baddEventListener\(\s*["'](scroll|wheel)["']\s*,\s*(\w+)?/g)) {
    const call = enclosed(text, text.indexOf("(", m.index));
    const named = m[3] && !/^(async|function)$/.test(m[3]) && new RegExp(`(?:function\\s+${m[3]}\\b|\\b${m[3]}\\s*=)`).exec(text);
    const start = named ? text.indexOf("{", named.index) : -1;
    const body = call + (start < 0 ? "" : enclosed(text, start));
    if (m[2] === "scroll" ? /\.style\.(?:transform|translate|opacity|top|left|scale|rotate|filter)\s*=|\.style\.setProperty\(|\bgsap\.(?:to|set)\(/.test(body) : /^(?:window|document)/.test(m[1] ?? "") && /preventDefault\(/.test(body) && !/ctrlKey|metaKey|zoom/i.test(body))
      add("scroll-motion", m.index, m[2] === "scroll" ? "sets styles from a scroll handler" : "takes over the wheel");
  }
}

function checkTag(tag: Tag, ctx: Context, add: Add): void {
  const { name } = tag;
  const icon = name === "Icon" || name === "uio-icon" ? attr(tag, "name") : /^[A-Z]|^uio-/.test(name) || hasAttr(tag, "uioButton") ? attr(tag, "icon") : undefined;
  if (icon && ctx.icons && !ctx.icons.has(iconKey(icon))) add("unregistered-icon", tag.offset, `icon "${icon}"`, icon);
  const named = hasAttr(tag, "aria-label") || hasAttr(tag, "aria-labelledby") || hasAttr(tag, "title") || hasAttr(tag, "accessibilityLabel") || hasAttr(tag, "label") || hasSpread(tag);

  if (/^(div|span|li|p|section|article|tr|td|img|svg)$/.test(name) && isClickable(tag) && !hasAttr(tag, "role") && !hasSpread(tag) && attr(tag, "aria-hidden") !== "true") {
    // Stopping propagation is plumbing, not an action.
    if (!STOPS.test(tag.attrs)) add("clickable-element", tag.offset, `<${name}> with a click handler`);
  }
  if (name === "a" && isClickable(tag) && !hasAttr(tag, "href") && !hasAttr(tag, "routerLink") && !hasAttr(tag, "to") && !hasSpread(tag)) add("clickable-element", tag.offset, "<a> without href");

  if (/^(img|Image|NextImage|NuxtImg)$/.test(name) && !hasAttr(tag, "alt") && !hasSpread(tag) && !hasAttr(tag, "aria-hidden") && !hasAttr(tag, "source")) add("image-alt", tag.offset, `<${name}>`);

  if (/(^b|B)utton$|^(Pressable|TouchableOpacity)$/.test(name) && !/Scroll(Up|Down)Button$/.test(name) && !named && !tag.inAttribute) {
    const { text, dynamic } = visibleText(tag.inner);
    const children = [...tag.inner.matchAll(/<([A-Za-z][\w.:-]*)/g)].map((m) => m[1]!);
    const iconOnly = children.length > 0 && children.every((c) => /^(svg|path|g|circle|line|rect|polyline|polygon|i|Feather|Ionicons|MaterialIcons|Iconify)$|Icon$/.test(c));
    if (!text && !dynamic && (iconOnly || (!tag.inner.trim() && /^(Icon)?Button$|^button$/.test(name) && /(?:^|\s)(icon|startIcon|leftIcon)=/.test(tag.attrs)))) add("unnamed-control", tag.offset, `<${name}> containing only an icon`);
    if (VAGUE.test(text) && !dynamic && children.length === 0) add("vague-label", tag.offset, `"${text}"`, text.toLowerCase());
  }
  if (/^(a|Link|NextLink|RouterLink|NuxtLink)$/.test(name) && !named) {
    const { text, dynamic } = visibleText(tag.inner);
    if (VAGUE.test(text) && !dynamic) add("vague-label", tag.offset, `link "${text}"`, text.toLowerCase());
  }
  if (/^(input|select|textarea)$/.test(name) && !named && !hasAttr(tag, "id") && !NO_LABEL_NEEDED.has(attr(tag, "type") ?? "") && !tag.ancestors.some((a) => /label|field|control/i.test(a)) && !/\buio[A-Z]/.test(tag.attrs)) {
    add("unlabelled-field", tag.offset, `<${name}>${hasAttr(tag, "placeholder") ? " with only a placeholder" : ""}`);
  }
  const label = attr(tag, "aria-label");
  if (label && /(^|[a-z])(button|a|link)$/i.test(name) && ROLE_WORD.test(label)) add("redundant-name", tag.offset, `"${label}"`);
  const only = tag.inner.trim();
  if (only.length <= 16 && EMOJI.test(only) && (/(^|[a-z])button$/i.test(name) || /icon/i.test(attr(tag, "class") ?? attr(tag, "className") ?? ""))) add("emoji-icon", tag.offset, only);
  const tabindex = /tabindex=(?:["'{]+)([1-9]\d*)/i.exec(tag.attrs);
  if (tabindex) add("positive-tabindex", tag.offset, `tabindex ${tabindex[1]}`);
  if (name === "meta" && attr(tag, "name") === "viewport" && /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\b/.test(tag.attrs)) add("zoom-blocked", tag.offset, "viewport meta");
}

/** Swift, Kotlin and Dart: only what a pattern can settle on its own. */
type Each = (re: RegExp, rule: string, detail: (m: RegExpMatchArray) => string, value?: (m: RegExpMatchArray) => string) => void;

function checkNative(file: SourceFile, add: Add): void {
  const each: Each = (re, rule, detail, value) => {
    for (const m of file.text.matchAll(re)) add(rule, m.index!, detail(m), value?.(m));
  };
  if (!DEFINES.test(file.path)) {
    if (file.ext === ".swift") each(/\b(?:UI|NS)?Color\((?:red|hex|\.sRGB|displayP3Red)[^)]*\)|#colorLiteral\([^)]*\)/g, "raw-color", (m) => m[0], (m) => m[0]);
    if (file.ext === ".kt") each(/\bColor\(0x[0-9a-fA-F]{6,8}\)|\bColor\.(?:Red|Blue|Green|Gray|LightGray|DarkGray|Black|White)\b/g, "raw-color", (m) => m[0], (m) => m[0]);
    if (file.ext === ".dart") each(/\bColor\(0x[0-9a-fA-F]{6,8}\)|\bColors\.(?!transparent)\w+/g, "raw-color", (m) => m[0], (m) => m[0]);
  }
  if (file.ext === ".swift" && !DEFINES.test(file.path)) {
    // White text on a tinted button and a translucent scrim both work in dark mode. These don't change with it.
    each(/\bColor\.(?:white|black)\b(?!\s*\.opacity)|\.background\(\s*\.(?:white|black)\s*\)|\.foreground(?:Color|Style)\(\s*\.black\s*\)/g, "raw-color", (m) => `${m[0]} stays the same in dark mode`, (m) => m[0]);
  }
  if (file.ext === ".swift") {
    for (const m of file.text.matchAll(/\b(?:Image|Text)\(/g)) {
      const open = m.index + m[0].length;
      const after = file.text.slice(open + balanced(file.text, open).length + 1);
      const chain = /^(?:\s*\.\w+(?:\([^()]*(?:\([^()]*\)[^()]*)*\))?(?:\s*\{[^{}]*\})?)*/.exec(after)![0];
      if (/\.onTapGesture\b/.test(chain) && !/\.accessibility(?:AddTraits|Action|Hidden)/.test(chain)) add("clickable-element", m.index, `${m[0].slice(0, -1)} with a tap gesture`);
    }
  }
  if (file.ext === ".swift") checkSwift(file, each);
  if (file.ext === ".kt") checkKotlin(file, each);
  if (file.ext === ".xml") checkAndroidXml(file, each);
  if (file.ext === ".swift") each(/\bButton\s*(?:\([^)]*\))?\s*\{[^{}]*\}\s*label:\s*\{\s*Image\(systemName:[^)]*\)\s*(?:\.(?!accessibility)\w+\([^)]*\)\s*)*\}(?!\s*\.accessibilityLabel)/g, "unnamed-control", () => "Button whose label is only an image");
  if (file.ext === ".dart") {
    for (const m of file.text.matchAll(/\bIconButton(?:\.\w+)?\(/g)) {
      if (!/\btooltip\s*:/.test(balanced(file.text, m.index + m[0].length))) add("unnamed-control", m.index, "IconButton without a tooltip");
    }
  }
}

/** Each of these is one of Apple's own rules, and the page that has it is named in the references. */
function checkSwift(file: SourceFile, each: Each): void {
  const { text } = file;
  each(/\.font\(\.system\(size:\s*[\d.]+[^)]*\)|\.custom\(\s*[^()]*,\s*fixedSize:/g, "fixed-type", (m) => m[0]);
  each(/\.tabItem\s*\{\s*Image\((?:[^()]|\([^()]*\))*\)\s*\}/g, "unnamed-control", () => "tab with only an image");
  // With a secure field in the same file, this is the "show password" half of the pair.
  if (!/\bSecureField\b/.test(text)) each(/\bTextField\(\s*"[^"]*\b(?:password|passcode)\b[^"]*"/gi, "plain-password", (m) => m[0]);
  each(/\bButton\(\s*"[^"]*Apple Pay[^"]*"/g, "store-button", (m) => `${m[0]}) → PayWithApplePayButton`);
  each(/\bPayWithApplePayButton\((?:[^()]|\([^()]*\))*\)(?:\s*\{[^{}]*\})?(?:\s*\.\w+\((?:[^()]|\([^()]*\))*\))*?\s*\.disabled\(/g, "store-button", () => "disabled. Say what's missing after the tap");
  if (/\bASAuthorizationAppleIDProvider\b|Sign in with Apple|Continue with Apple/i.test(text)) each(/\b(?:UI)?Image\(\s*systemName:\s*"(?:apple\.logo|applelogo)"/g, "store-button", () => "hand-made Apple sign-in → SignInWithAppleButton");
  each(/\.alert\(\s*"((?:Error|Oops|Warning|Alert)[!.]?)"|UIAlertController\(\s*title:\s*"((?:Error|Oops|Warning|Alert)[!.]?)"/g, "vague-label", (m) => `alert titled "${m[1] ?? m[2]}". Say what happened`);
  each(/UIAlertAction\(\s*title:\s*"(?:Yes|No)"|\.(?:alert|confirmationDialog)\([^{}]*\)\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*?\bButton\(\s*"(?:Yes|No)"/g, "vague-label", () => "Yes or No in an alert. Name the result, and call the other Cancel");
  // `?? UIScreen.main.bounds` is a fallback for when the window isn't known yet.
  each(/(?<!\?\?\s*)\bUIScreen\.main\.(?:nativeBounds|bounds)\b/g, "fixed-screen", (m) => `${m[0]} is the screen, not the window`, (m) => m[0]);
  each(/\.toolbarBackground\(\s*(?!\.(?:hidden|automatic|visible|clear)\b)[^)]*\bfor:\s*\.(?:navigationBar|tabBar|bottomBar)|\.configureWithOpaqueBackground\(\)|\bUI(?:NavigationBar|TabBar|Toolbar)\.appearance\(\)\.(?:barTintColor|backgroundColor|isTranslucent)\s*=/g, "system-bars", (m) => m[0]);
  each(/\.accessibilityLabel\(\s*"([^"]*\S\s(?:button|icon))"/gi, "redundant-name", (m) => `"${m[1]}"`);
}

function checkKotlin(file: SourceFile, each: Each): void {
  each(/IconButton\([^)]*\)\s*\{\s*Icon\([^{}]*contentDescription\s*=\s*null/g, "unnamed-control", () => "IconButton whose Icon has no contentDescription");
  each(/\boverride\s+fun\s+onBackPressed\s*\(/g, "back-ignored", () => "onBackPressed");
  each(/(?:requestedOrientation\s*=|setRequestedOrientation\s*\()\s*(?:ActivityInfo\.)?(SCREEN_ORIENTATION_(?:REVERSE_|SENSOR_|USER_)?(?:PORTRAIT|LANDSCAPE))\b/g, "fixed-screen", (m) => m[1]!);
  each(/^import\s+androidx\.compose\.material\.(?!icons\b|ripple\b)[\w.*]+/gm, "outdated-native", (m) => `${m[0].replace(/^import\s+/, "")} → androidx.compose.material3`, () => "androidx.compose.material");
  const newer: Record<string, string> = { ModalNavigationDrawer: "an expanded navigation rail (ModalWideNavigationRail)", PermanentNavigationDrawer: "an expanded navigation rail (WideNavigationRail)", MediumTopAppBar: "MediumFlexibleTopAppBar", LargeTopAppBar: "LargeFlexibleTopAppBar", BottomAppBar: "a docked toolbar (FlexibleBottomAppBar)" };
  each(/(?<![\w.])(ModalNavigationDrawer|PermanentNavigationDrawer|MediumTopAppBar|LargeTopAppBar|BottomAppBar)\s*\(/g, "outdated-native", (m) => `${m[1]} → ${newer[m[1]!]}`, (m) => m[1]!);
  each(/\b(?:contentColor|tint|textColor|iconContentColor|titleContentColor)\s*=\s*(?:MaterialTheme\.)?colorScheme\.(?!on[A-Z])\w*[cC]ontainer(?:Low|Lowest|High|Highest)?\b/g, "color-role", (m) => m[0]);
  each(/\bcontentDescription\s*=\s*"([^"]*\S\s(?:button|icon))"/gi, "redundant-name", (m) => `"${m[1]}"`);
  each(/\b\w*Button\s*\((?:[^()]|\([^()]*\))*\)\s*\{\s*Text\(\s*(?:text\s*=\s*)?"(Yes|No|Submit)"/g, "vague-label", (m) => `"${m[1]}"`, (m) => m[1]!.toLowerCase());
}

/** The manifest, and layouts written before Compose. */
function checkAndroidXml(file: SourceFile, each: Each): void {
  // Games are exempt, and the manifest says when it's one.
  if (!/android:appCategory\s*=\s*"game"/.test(file.text)) each(/android:(?:screenOrientation\s*=\s*"(?:reverse|sensor|user)?(?:portrait|landscape)"|resizeableActivity\s*=\s*"false"|(?:min|max)AspectRatio\s*=\s*"[^"]*")/gi, "fixed-screen", (m) => m[0]);
  each(/android:enableOnBackInvokedCallback\s*=\s*"false"/g, "back-ignored", (m) => m[0]);
  each(/windowOptOutEdgeToEdgeEnforcement"?\s*>\s*true/g, "system-bars", () => "windowOptOutEdgeToEdgeEnforcement, which Android 16 ignores");
  each(/(?:android:textSize\s*=\s*"|name="android:textSize"\s*>\s*)([\d.]+(?:dp|dip|px))\b/g, "fixed-type", (m) => `text size ${m[1]} → sp`);
  if (/res\/layout/.test(file.path)) each(/android:(?:textColor|background|backgroundTint|tint)\s*=\s*"(#[0-9a-fA-F]{3,8})"/g, "raw-color", (m) => m[0], (m) => m[1]!);
  each(/<ImageButton\b(?![^>]*android:contentDescription)[^>]*>/g, "unnamed-control", () => "ImageButton without contentDescription");
}

/** The text from just after an opening parenthesis to the one that closes it. */
function balanced(text: string, from: number): string {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return text.slice(from, i);
  }
  return text.slice(from);
}
