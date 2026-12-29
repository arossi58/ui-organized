import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { findTopic, guide, GuideError, PLATFORMS, topics } from "../guide/guide.js";
import { BrowserError } from "../look/browser.js";
import { CHECKS, formatLook, look, shotsDir, toUrl } from "../look/look.js";
import { audit, formatAudit } from "./audit.js";
import { contrast, parseColor, toHex } from "./color.js";
import { formatCandidates, learn, writeRules } from "./learn.js";
import { buildProfile, formatProfile, type Profile } from "./profile.js";
import { RULE, RULES } from "./rules.js";
import { buildTheme, FORMATS, formatTheme, reportTheme, type Format, type ThemeInput } from "./theme.js";
import { nearest, resolveColor, resolveValue, roleOf, similarNames, tokenCheck, type Role } from "./tokens.js";

/**
 * The script the skills run. It answers in a few lines what would otherwise take
 * an agent dozens of file reads, and it gives the same answer every time.
 */
const USAGE = `design.mjs — measure a project's interface code

  profile                      What it's built with: system, platforms, tokens, modes
  audit [path…]                Findings by rule, worst first
      --changed                Only files changed against the main branch
      --rule <id,id>           Only these rules (audit --rules lists them)
      --limit <n>              Examples per rule. Default 4
      --fail-on <severity>     Exit 1 if there are findings at or above it
  look <url|file.html>         Open it in the Chrome you have, and measure what only
                               shows when it runs: contrast over images, names,
                               Tab order and focus, overflow. Saves screenshots
      --widths <320,375,1280>  Window widths
      --wait <ms|selector>     What to wait for before looking
      --shots <dir>            Where pictures go. Default: a temporary folder
      --compare <dir>          Say what changed since the pictures in that folder
  guide <ios|android> <topic> [words…]
                               Apple's or Google's current guidelines on it. The words
                               pick the parts you need. No topic lists them
  token <value|name> [prop]    The token for a value (token "#1a73e8" color), or
                               a token's value in every mode (token --color-x)
  contrast <text> <background> The ratio in every mode. Takes tokens or colours
  theme --brand <colour>       A complete light and dark theme, every pair checked.
                               In a UI Organized project, a real theme bundle
      --accent, --neutral <c>  A second colour, and one to tint the greys (a very
                               light or dark one becomes that mode's background)
      --heading, --body <f>    Typefaces. "Family" or "Family:400,500,600,700"
      --type <16/1.25>         Base size and ratio
      --radius, --space <px>   Corner radius, spacing unit
      --contrast <aa|aaa>      Default aa
      --format <f>             ${FORMATS.join(", ")} or uio. Default: what the project uses
      --name, --mode           For uio: the theme's name, and light, dark or system
      --out <path>             Write it, instead of printing it
  learn                        Patterns that keep recurring, and rules to stop them
      --write <id,id>          Write approved rules

  --json                       Machine-readable output
  --cwd <dir>                  The project. Default: the current directory
`;

export const COMMANDS = ["profile", "audit", "token", "contrast", "theme", "look", "guide", "learn"];

class UsageError extends Error {}

interface Args {
  positional: string[];
  flags: Map<string, string | true>;
}

const TAKES_VALUE = new Set(["cwd", "limit"]);
const SWITCHES = new Set(["json", "help"]);
/** Per command, so that `token --radius` still looks up a token called that. */
const OPTIONS: Record<string, { values?: string[]; switches?: string[] }> = {
  audit: { values: ["rule", "fail-on"], switches: ["changed", "rules"] },
  look: { values: ["widths", "wait", "shots", "compare", "fail-on"] },
  learn: { values: ["write"] },
  theme: { values: ["brand", "accent", "neutral", "heading", "body", "type", "radius", "space", "contrast", "format", "name", "mode", "out"] },
};

function parse(argv: string[]): Args {
  const positional: string[] = [];
  const flags = new Map<string, string | true>();
  const own = OPTIONS[argv.find((a) => a in OPTIONS) ?? ""];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    const name = arg.slice(2);
    // `--color-surface` is a token to look up, not an option.
    if (arg.startsWith("--") && (TAKES_VALUE.has(name) || own?.values?.includes(name))) {
      const value = argv[++i];
      if (value === undefined) throw new UsageError(`${arg} needs a value.`);
      flags.set(name, value);
    } else if (arg.startsWith("--") && (SWITCHES.has(name) || own?.switches?.includes(name))) flags.set(name, true);
    else if (arg === "-h") flags.set("help", true);
    else positional.push(arg);
  }
  return { positional, flags };
}

const BAR = { high: 0, medium: 1, low: 2 };

const ids = (value: string | true | undefined): string[] => (typeof value === "string" ? value.split(",").map((s) => s.trim()).filter(Boolean) : []);

const hex = (value: string): string => {
  const c = parseColor(value);
  if (!c) return value;
  return `${toHex(c)}${c.a < 1 ? ` at ${Math.round(c.a * 100)}%` : ""}`;
};

/** `color-x`, `--color-x` and `var(--color-x)` are the same request. */
const asValue = (profile: Profile, input: string): string => {
  if (/^var\(|^#|\(/.test(input) || parseColor(input)) return input;
  const name = input.startsWith("--") ? input : `--${input}`;
  return profile.tokens.known.has(name) ? `var(${name})` : input;
};

function tokenCommand(profile: Profile, query: string, prop: string | undefined): string {
  const name = /^var\((--[\w-]+)/.exec(query)?.[1] ?? (query.startsWith("--") ? query : profile.tokens.tokens.has(`--${query}`) ? `--${query}` : undefined);
  if (name) {
    if (!profile.tokens.tokens.has(name)) {
      const near = similarNames(profile.tokens, name, 4);
      return `${name} isn't defined.${near.length ? ` Closest: ${near.join(", ")}` : ""}`;
    }
    const values = profile.tokens.modes.map((m) => [m.name, resolveValue(profile.tokens, `var(${name})`, m.active)] as const);
    const same = new Set(values.map(([, v]) => v)).size === 1;
    return `${name}  ${same ? hex(values[0]?.[1] ?? "unresolved") : values.map(([m, v]) => `${m}: ${v === undefined ? "unset" : hex(v)}`).join("  ")}`;
  }
  const role: Role = prop ? (roleOf(prop) ?? (prop as Role)) : parseColor(query) ? "color" : "space";
  const matches = nearest(profile.tokens, query, role, 5);
  if (matches.length) return matches.map((m) => `${m.name}${m.exact ? "  exact" : `  off by ${m.off < 1 ? m.off.toFixed(3) : `${m.off}px`}`}`).join("\n");
  if (parseColor(query) || /^\d/.test(query)) return `No token near ${query} for ${prop ?? role}.`;
  // Anything else is a search by name.
  const words = query.toLowerCase().split(/[\s-]+/);
  const hits = [...profile.tokens.tokens.keys()].filter((n) => words.every((w) => n.toLowerCase().includes(w)));
  return hits.length ? hits.slice(0, 20).join("\n") : `No token matches "${query}".`;
}

function contrastCommand(profile: Profile, text: string, background: string): string {
  const lines: string[] = [];
  for (const mode of profile.tokens.modes) {
    const fg = resolveColor(profile.tokens, asValue(profile, text), mode.active);
    const bg = resolveColor(profile.tokens, asValue(profile, background), mode.active);
    if (!fg || !bg) {
      lines.push(`${mode.name}: can't resolve ${fg ? background : text}`);
      continue;
    }
    if (bg.a < 1) {
      lines.push(`${mode.name}: ${background} is translucent, so the ratio depends on what's behind it`);
      continue;
    }
    const ratio = contrast(fg, bg);
    const verdict = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "large text and icons only" : "fails";
    // Rounded down: 4.496 isn't 4.5.
    lines.push(`${mode.name}: ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1 ${verdict}`);
  }
  return lines.join("\n");
}

const number = (value: string | undefined, name: string, fallback: number, min: number, max: number): number => {
  if (value === undefined) return fallback;
  const n = Number(value.replace(/px$/, ""));
  if (!(n >= min && n <= max)) throw new UsageError(`--${name} takes a number from ${min} to ${max}.`);
  return n;
};

async function themeCommand(profile: Profile, flags: Map<string, string | true>, root: string): Promise<string> {
  const get = (name: string): string | undefined => flags.get(name) as string | undefined;
  const brand = get("brand");
  if (!brand) throw new UsageError("theme needs --brand <colour>. Take it from the subject, not a default.");
  for (const name of ["brand", "accent", "neutral"]) if (get(name) && !parseColor(get(name)!)) throw new UsageError(`--${name}: "${get(name)}" isn't a colour. Use hex, rgb(), hsl() or oklch().`);
  const [base, ratio] = (get("type") ?? "16/1.25").split("/");
  const type: [number, number] = [number(base, "type", 16, 12, 24), number(ratio, "type", 1.25, 1.05, 1.7)];
  const [level, mode] = [get("contrast") ?? "aa", get("mode") ?? "light"];
  if (level !== "aa" && level !== "aaa") throw new UsageError("--contrast takes aa or aaa.");
  if (mode !== "light" && mode !== "dark" && mode !== "system") throw new UsageError("--mode takes light, dark or system.");
  const systems = profile.systems.map((s) => s.id);
  const format = get("format") ?? (systems.includes("ui-organized") ? "uio" : systems.includes("shadcn") ? "shadcn" : profile.styling.some((s) => /Tailwind/.test(s)) ? "tailwind" : "css");
  if (format !== "uio" && !FORMATS.includes(format as Format)) throw new UsageError(`--format takes ${FORMATS.join(", ")} or uio.`);
  const out = get("out") && resolve(root, get("out")!);
  const optional = (name: string, min: number, max: number): number | undefined => (get(name) ? number(get(name), name, 0, min, max) : undefined);

  if (format === "uio") {
    if (!out) throw new UsageError("A UI Organized theme is a folder. Say where with --out <folder>, outside src.");
    if (get("accent") || level === "aaa") throw new UsageError(`UI Organized themes have ${get("accent") ? "one brand colour, so leave out --accent" : "AA contrast here. The Theme Builder adds a high contrast mode"}.`);
    if (existsSync(out) && readdirSync(out).length) throw new UsageError(`${relative(root, out) || "."} isn't empty. Choose a new folder.`);
    const { buildUioTheme } = (await import(new URL("./theme.mjs", import.meta.url).href)) as typeof import("../theme/uio.js");
    const icons = profile.icons.join(" ");
    const files = buildUioTheme({
      name: get("name") ?? basename(out), brand: toHex(parseColor(brand)!), neutral: get("neutral") && toHex(parseColor(get("neutral")!)!), heading: get("heading"), body: get("body"),
      type: get("type") ? type : undefined, radius: optional("radius", 0, 32), space: optional("space", 2, 8), mode,
      icons: /tabler/.test(icons) ? "tabler" : /heroicons/.test(icons) ? "heroicons" : "lucide",
    });
    mkdirSync(out, { recursive: true });
    for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
    const folder = relative(root, out) || ".";
    return `Wrote ${folder}/ (${Object.keys(files).join(", ")}), as the Theme Builder would export it.\nApply it, with its own checks on fonts and tokens:\n  npx @ui-organized/cli theme ${folder}\nTo adjust it by eye, load ${folder}/theme.json in the Theme Builder.`;
  }

  const family = (name: string): string | undefined => get(name)?.split(":")[0]!.trim();
  const input: ThemeInput = { brand, accent: get("accent"), neutral: get("neutral"), heading: family("heading"), body: family("body"), type, radius: number(get("radius"), "radius", 8, 0, 32), space: number(get("space"), "space", 4, 2, 8), level };
  const theme = buildTheme(input);
  const text = formatTheme(theme, input, format as Format);
  const fonts = input.heading || input.body ? "\nLoad the typefaces yourself: this names them and doesn't fetch them." : "";
  if (!out) return `${text}\n/*\n${reportTheme(theme)}${fonts}\n*/`;
  if (existsSync(out)) throw new UsageError(`${relative(root, out)} already exists. Print it without --out and merge by hand, or choose another path.`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text);
  return `Wrote ${relative(root, out)} (${format}).\n${reportTheme(theme)}${fonts}`;
}

export async function run(argv: string[], write: (text: string) => void = (t) => void process.stdout.write(t)): Promise<number> {
  try {
    const { positional, flags } = parse(argv);
    const [command, ...rest] = positional;
    if (!command || flags.has("help")) {
      write(USAGE);
      return command || flags.has("help") ? 0 : 2;
    }
    if (command === "audit" && flags.has("rules")) {
      write(`${RULES.map((r) => `${r.id.padEnd(20)} ${r.severity.padEnd(6)} ${r.skill}`).join("\n")}\n`);
      return 0;
    }
    if (!COMMANDS.includes(command)) throw new UsageError(`Unknown command "${command}".`);
    const only = ids(flags.get("rule"));
    const unknown = only.find((id) => !RULE.has(id));
    if (unknown) throw new UsageError(`Unknown rule "${unknown}". audit --rules lists them.`);
    const failOn = flags.get("fail-on");
    if (failOn !== undefined && !["high", "medium", "low"].includes(String(failOn))) throw new UsageError("--fail-on takes high, medium or low.");
    const limit = Number(flags.get("limit") ?? 4);
    if (!Number.isInteger(limit) || limit < 0) throw new UsageError("--limit takes a whole number.");
    if (command === "token" && !rest[0]) throw new UsageError("token needs a value or a name.");
    if (command === "contrast" && rest.length !== 2) throw new UsageError("contrast needs a text colour and a background.");

    const root = resolve(typeof flags.get("cwd") === "string" ? (flags.get("cwd") as string) : ".");
    const json = flags.has("json");
    const print = (text: string): void => write(`${text}\n`);

    if (command === "look") {
      if (!rest[0]) throw new UsageError("look needs an address or an HTML file.");
      const widths = ids(flags.get("widths") ?? "320,375,1280").map(Number);
      if (!widths.length || widths.some((w) => !(w >= 200 && w <= 4000))) throw new UsageError("--widths takes numbers from 200 to 4000.");
      const compare = flags.has("compare") ? resolve(root, flags.get("compare") as string) : undefined;
      if (compare && !existsSync(compare)) throw new UsageError(`There's no ${relative(root, compare)}. Take the first pictures with --shots ${relative(root, compare)}.`);
      if (compare && flags.has("shots") && resolve(root, flags.get("shots") as string) === compare) throw new UsageError("--shots and --compare are the same folder, which would replace the pictures you're comparing with.");
      const result = await look({ url: toUrl(rest[0], root), compare, known: tokenCheck(buildProfile(root).tokens), widths, wait: flags.get("wait") as string | undefined, shots: flags.has("shots") ? resolve(root, flags.get("shots") as string) : shotsDir() });
      print(json ? JSON.stringify(result, null, 2) : formatLook(result, limit));
      return failOn && result.findings.some((f) => BAR[CHECKS[f.rule]!.severity] <= BAR[failOn as keyof typeof BAR]) ? 1 : 0;
    }
    if (command === "guide") {
      const platform = PLATFORMS[(rest[0] ?? "").toLowerCase()];
      if (!platform) throw new UsageError("guide needs ios or android, then a topic.");
      if (!rest[1]) {
        print(topics(platform).join(", "));
        return 0;
      }
      const topic = findTopic(platform, rest[1]) ?? findTopic(platform, rest.slice(1).join(" "));
      if (!topic) throw new UsageError(`No topic like "${rest[1]}". There are: ${topics(platform).join(", ")}`);
      print(await guide(platform, topic, rest.slice(2), rest[0]));
      return 0;
    }
    const profile = buildProfile(root);

    if (command === "profile") {
      if (json) {
        const { files, tokens, components, deps: _deps, ...facts } = profile;
        print(JSON.stringify({ ...facts, files: files.length, components: Object.fromEntries(components), tokens: { count: tokens.tokens.size, sources: tokens.sources, modes: tokens.modes.map((m) => m.name), unresolved: tokens.unresolved } }, null, 2));
      } else print(formatProfile(profile));
      return 0;
    }
    if (command === "token") {
      print(tokenCommand(profile, rest[0]!, rest[1]));
      return 0;
    }
    if (command === "contrast") {
      print(contrastCommand(profile, rest[0]!, rest[1]!));
      return 0;
    }
    if (command === "theme") {
      print(await themeCommand(profile, flags, root));
      return 0;
    }
    if (command === "learn") {
      const candidates = learn(profile, audit(profile, { paths: [], changed: false, rules: [] }));
      const chosen = ids(flags.get("write"));
      if (chosen.length) print(`Wrote ${writeRules(profile, candidates, chosen, new Date().toISOString().slice(0, 10)).join(", ")}`);
      else print(json ? JSON.stringify(candidates, null, 2) : formatCandidates(candidates));
      return 0;
    }
    const result = audit(profile, { paths: rest, changed: flags.has("changed"), rules: only });
    print(json ? JSON.stringify({ files: result.files, findings: result.findings.map(({ offset: _offset, ...f }) => ({ ...f, severity: RULE.get(f.rule)!.severity })) }, null, 2) : formatAudit(profile, result, limit));
    return failOn && result.findings.some((f) => BAR[RULE.get(f.rule)!.severity] <= BAR[failOn as keyof typeof BAR]) ? 1 : 0;
  } catch (error) {
    if (error instanceof UsageError || error instanceof BrowserError || error instanceof GuideError || (error instanceof Error && command(error))) {
      process.stderr.write(`${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

/** Errors with a message meant for the person running it, rather than a bug. */
const command = (error: Error): boolean => /^(No candidate called|".*" needs a decision)/.test(error.message);
