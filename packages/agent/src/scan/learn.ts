import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Audit } from "./audit.js";
import { STYLE } from "./files.js";
import type { Profile } from "./profile.js";
import { RULE } from "./rules.js";
import { nearest, type Role } from "./tokens.js";

/**
 * What keeps going wrong here, and the rule that would stop it.
 *
 * `rule` can be written as guidance as it stands. `decision` needs a person to
 * choose (two dialogs exist; which one is right?), and `gap` means the system
 * itself is missing something, which no rule fixes.
 */
export interface Candidate {
  id: string;
  kind: "rule" | "decision" | "gap";
  title: string;
  /** The guidance, one instruction a line. */
  body: string[];
  count: number;
  files: string[];
  /** Already written by an earlier run. */
  written: boolean;
  /** Rule files that seem to say this already, in someone's own words. */
  covered: string[];
}

const MIN_COUNT = 3;
const MIN_FILES = 2;
const MARK = "ui-designer:";

/** How people word these rules themselves, so one isn't written twice. */
const COVERS: Record<string, RegExp> = {
  "raw-color": /\bhex\b|hard-?cod\w* (?:\w+ )?colou?rs?|raw colou?rs?/i,
  "raw-size": /\bpx\b|hard-?cod\w* (?:\w+ )?(?:spacing|sizes?|values?)|spacing tokens?/i,
  "native-control": /(?:raw|native|plain) (?:html|<?button|elements?|controls?)|instead of <(?:button|input|select)/i,
  "unnamed-control": /aria-label|accessible name|accessibilityLabel/i,
  "clickable-element": /onClick on|clickable (?:div|span|element)/i,
  "image-alt": /\balt\b/i,
  important: /!important/i,
};

/**
 * Pairs people use for the same thing. Both in one product reads as two things.
 * Delete and Remove, or Save and Apply, aren't here: those can differ on purpose.
 */
const TERMS: [string, string][] = [
  ["Sign in", "Log in"], ["Sign out", "Log out"], ["Sign up", "Register"], ["Edit", "Modify"],
  ["Settings", "Preferences"], ["Email", "E-mail"],
];
const SYNONYMS = [
  ["Dialog", "Modal"], ["Toast", "Snackbar", "Notification"], ["Spinner", "Loader", "Loading"], ["Tag", "Badge", "Chip", "Pill"],
  ["Drawer", "Sheet", "SidePanel"], ["Dropdown", "DropdownMenu", "Menu"], ["Input", "TextField", "TextInput"], ["Switch", "Toggle"],
];

export function learn(profile: Profile, { findings }: Audit): Candidate[] {
  const out: Omit<Candidate, "written" | "covered">[] = [];
  const unique = (items: string[]): string[] => [...new Set(items)];

  // 1. Findings that keep coming back.
  for (const [id, rule] of RULE) {
    const own = findings.filter((f) => f.rule === id);
    const files = unique(own.map((f) => f.path));
    if (own.length < (rule.severity === "high" ? MIN_FILES : MIN_COUNT) || files.length < MIN_FILES) continue;
    const body = [rule.guidance];
    const values = tally(own.map((f) => f.value));
    if (id === "raw-color" || id === "raw-size") {
      for (const [value, n] of values.filter(([, n]) => n >= 2).slice(0, 10)) {
        const [role, literal] = [value.slice(0, value.indexOf(" ")), value.slice(value.indexOf(" ") + 1)];
        if (id === "raw-size" && literal.includes(" ")) continue;
        // White and black depend on what's behind them, so no one swap is right.
        if (/^#(f{3}|f{6}|0{3}|0{6})$/.test(literal)) continue;
        // The audit knows where each value was used, so take its answer over a fresh guess.
        const advised = /→ (near )?(--[\w-]+)/.exec(tally(own.filter((f) => f.value === value).map((f) => f.detail))[0]?.[0] ?? "");
        const match = id === "raw-color" ? advised && { name: advised[2]!, exact: !advised[1] } : nearest(profile.tokens, literal, role as Role, 1)[0];
        if (match) body.push(`Instead of \`${literal}\`${role === "color" ? "" : ` for ${role}`}, use \`var(${match.name})\`${match.exact ? "" : " (closest)"}. Seen ${n} times.`);
      }
    } else if (id === "native-control") {
      for (const f of dedupe(own.map((f) => f.detail)).slice(0, 6)) body.push(f.replace("→", "becomes"));
    } else if (id === "unknown-token") {
      for (const f of dedupe(own.map((f) => f.detail)).filter((d) => d.includes("→")).slice(0, 8)) body.push(`\`${f.replace(" → ", "` doesn't exist; use `").replace(" or ", "` or `")}\`.`);
    }
    out.push({ id, kind: "rule", title: title(id), body, count: own.length, files });
  }

  // 2. Values used again and again that no token covers.
  const literalOf = (value = ""): string => value.slice(value.indexOf(" ") + 1);
  for (const [value, n] of tally(findings.filter((f) => f.rule === "raw-color").map((f) => literalOf(f.value)))) {
    const files = unique(findings.filter((f) => f.rule === "raw-color" && literalOf(f.value) === value).map((f) => f.path));
    if (n < 4 || files.length < MIN_FILES || /^#(f{3}|f{6}|0{3}|0{6})$/.test(value) || nearest(profile.tokens, value, "color", 1).length) continue;
    out.push({ id: `token-gap-${value.replace(/[^a-z0-9]+/gi, "")}`, kind: "gap", title: `No token for ${value}`, body: [`Used ${n} times with nothing close in the theme. Add a semantic token for its role, or replace it with an existing colour.`], count: n, files });
  }

  // 3. The same class list pasted around: a component nobody has extracted.
  const clusters = new Map<string, string[]>();
  for (const f of profile.files) {
    for (const m of f.text.matchAll(/class(?:Name)?=(?:["']|\{["'`])([^"'`{}]{24,})["'`]/g)) {
      const classes = m[1]!.trim().split(/\s+/);
      if (classes.length < 5) continue;
      const key = classes.sort().join(" ");
      clusters.set(key, [...(clusters.get(key) ?? []), f.path]);
    }
  }
  const repeated = [...clusters].filter(([, paths]) => paths.length >= 3 && new Set(paths).size >= MIN_FILES).sort((a, b) => b[1].length - a[1].length);
  for (const [i, [classes, paths]] of repeated.slice(0, 3).entries()) {
    out.push({ id: `repeated-markup-${i + 1}`, kind: "decision", title: "Repeated markup", body: [`\`${classes}\` is written out ${paths.length} times. Extract a component, or name the existing one to use.`], count: paths.length, files: unique(paths) });
  }

  // 4. Two components for one job.
  for (const [name, paths] of profile.components) {
    const definitions = paths.filter((p) => !/(^|\/)index\.\w+$/.test(p));
    if (definitions.length < 2 || !/^(Button|Input|Select|Card|Modal|Dialog|Tooltip|Tabs|Table|Badge|Avatar|Spinner|Toast|Checkbox|Switch|Dropdown|Menu)$/.test(name)) continue;
    // One per workspace package is a monorepo, not a duplicate.
    const areas = new Set(definitions.map((p) => /^((?:apps|packages|libs|examples|tooling)\/[^/]+)/.exec(p)?.[1] ?? "."));
    if (areas.size >= definitions.length) continue;
    out.push({ id: `duplicate-${name.toLowerCase()}`, kind: "decision", title: `${definitions.length} components named ${name}`, body: [`Decide which ${name} is right, and say so: ${definitions.slice(0, 4).join(", ")}.`], count: definitions.length, files: definitions });
  }
  for (const group of SYNONYMS) {
    const present = group.filter((n) => profile.components.get(n)?.some((p) => !/icons?\//i.test(p)));
    if (present.length < 2) continue;
    const files = present.map((n) => profile.components.get(n)![0]!);
    out.push({ id: `which-${present[0]!.toLowerCase()}`, kind: "decision", title: `${present.join(" and ")} overlap`, body: [`Say when to use each of ${present.join(", ")}, or retire one.`], count: present.length, files });
  }

  // 5. Breakpoints that have drifted apart.
  const breakpoints = new Map<number, string[]>();
  for (const f of profile.files) {
    if (!STYLE.has(f.ext) && !/\.(vue|svelte)$/.test(f.ext)) continue;
    for (const m of f.text.matchAll(/@media[^{]*?(?:min|max)?-?width\s*(?::|[<>]=?)\s*(\d+(?:\.\d+)?)(px|rem|em)/g)) {
      const px = Math.round(parseFloat(m[1]!) * (m[2] === "px" ? 1 : 16));
      breakpoints.set(px, [...(breakpoints.get(px) ?? []), f.path]);
    }
  }
  // 767 and 768 are one breakpoint seen from both sides.
  const distinct = [...breakpoints.keys()].sort((a, b) => a - b).filter((px, i, all) => i === 0 || px - all[i - 1]! > 1);
  if (distinct.length > 6) {
    const files = unique([...breakpoints.values()].flat());
    out.push({ id: "breakpoints", kind: "decision", title: `${distinct.length} different breakpoints`, body: [`In use: ${distinct.join(", ")}px. Agree on a short set and write it down.`], count: [...breakpoints.values()].flat().length, files });
  }

  // 6. Two words for one thing.
  for (const [a, b] of TERMS) {
    const uses = (term: string): string[] => profile.files.filter((f) => !STYLE.has(f.ext) && new RegExp(`(>|["'\`])\\s*${term}(?=\\s*(<|["'\`])|\\s+\\w+\\s*(<|["'\`]))`).test(f.text)).map((f) => f.path);
    const [x, y] = [uses(a), uses(b)];
    if (x.length < 2 || y.length < 2) continue;
    out.push({ id: `term-${a.toLowerCase().replace(/\s+/g, "-")}`, kind: "decision", title: `"${a}" and "${b}" both used`, body: [`Pick one: "${a}" (${x.length} files) or "${b}" (${y.length} files).`], count: x.length + y.length, files: unique([...x, ...y]) });
  }

  const ruleFiles = profile.rules.map((path) => ({ path, text: readFileSync(join(profile.root, path), "utf8") }));
  const rank = { rule: 0, gap: 1, decision: 2 };
  return out
    .map((c) => ({ ...c, written: ruleFiles.some((r) => r.text.includes(`${MARK}${c.id} `)), covered: ruleFiles.filter((r) => COVERS[c.id]?.test(r.text)).map((r) => r.path) }))
    .sort((a, b) => Number(a.written) - Number(b.written) || rank[a.kind] - rank[b.kind] || b.count - a.count);
}

const title = (id: string): string => id.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const dedupe = (items: string[]): string[] => tally(items).map(([v]) => v);

function tally(values: (string | undefined)[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function formatCandidates(candidates: Candidate[], limit = 12): string {
  if (!candidates.length) return "Nothing recurs often enough to need a rule yet.";
  const lines: string[] = [];
  const heading = { rule: "Rules to write", gap: "Gaps in the system", decision: "Decisions a person needs to make" };
  for (const kind of ["rule", "gap", "decision"] as const) {
    const own = candidates.filter((c) => c.kind === kind && !c.written);
    if (!own.length) continue;
    lines.push(`${heading[kind]}:`);
    for (const c of own.slice(0, limit)) {
      lines.push(`  ${c.id} · ${c.title} · ${c.count} in ${c.files.length} file(s): ${c.files.slice(0, 2).join(", ")}${c.files.length > 2 ? ", …" : ""}`);
      if (c.covered.length) lines.push(`    ${c.covered.join(" and ")} may already say this. If so, a check in CI will do more than a second rule.`);
      for (const line of c.body.slice(0, 6)) lines.push(`    ${line}`);
    }
    if (own.length > limit) lines.push(`  …${own.length - limit} more`);
  }
  const written = candidates.filter((c) => c.written);
  if (written.length) lines.push(`Already a rule, still being broken: ${written.map((c) => `${c.id} (${c.count})`).join(", ")}`);
  if (candidates.some((c) => c.kind === "rule" && !c.written)) lines.push("", "Write the ones the user approves with: learn --write <id,id>");
  return lines.join("\n");
}

/** The narrowest folder glob that covers the files, so a rule loads only where it applies. */
export function rulePaths(files: string[]): string[] {
  const exts = [...new Set(files.map((f) => f.slice(f.lastIndexOf(".") + 1)))].sort();
  const folders = files.map((f) => f.split("/").slice(0, -1));
  const common = folders.reduce((a, b) => a.slice(0, a.findIndex((part, i) => part !== b[i]) < 0 ? Math.min(a.length, b.length) : a.findIndex((part, i) => part !== b[i])));
  return [`${common.length ? `${common.join("/")}/` : ""}**/*.${exts.length > 1 ? `{${exts.join(",")}}` : exts[0]}`];
}

const START = `<!-- ${MARK}rules:start -->`;
const END = `<!-- ${MARK}rules:end -->`;

/**
 * Writes approved rules where the project's agents will read them.
 *
 * Claude Code loads `.claude/rules/*.md` only when a matching file is open, so a
 * rule there costs nothing the rest of the time. A project without `.claude/`
 * gets a marked section of AGENTS.md instead, which other agents read.
 */
export function writeRules(profile: Profile, candidates: Candidate[], ids: string[], today: string): string[] {
  const chosen = ids.map((id) => {
    const c = candidates.find((x) => x.id === id);
    if (!c) throw new Error(`No candidate called "${id}". Run learn to list them.`);
    if (c.kind !== "rule") throw new Error(`"${id}" needs a decision first, so there's nothing to write yet. Decide, then write the rule by hand.`);
    return c;
  });
  const why = (c: Candidate): string => `Found ${c.count} times in ${c.files.length} files on ${today}.`;
  if (existsSync(join(profile.root, ".claude"))) {
    return chosen.map((c) => {
      const path = `.claude/rules/design-${c.id}.md`;
      const text = `---\npaths:\n${rulePaths(c.files).map((p) => `  - "${p}"`).join("\n")}\n---\n\n# ${c.title}\n\n${c.body.map((b) => `- ${b}`).join("\n")}\n\n${why(c)}\n\n<!-- ${MARK}${c.id} -->\n`;
      mkdirSync(dirname(join(profile.root, path)), { recursive: true });
      writeFileSync(join(profile.root, path), text);
      return path;
    });
  }
  const file = join(profile.root, "AGENTS.md");
  const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
  const from = existing.indexOf(START);
  const to = existing.indexOf(END);
  const block = from >= 0 && to > from ? existing.slice(from + START.length, to).trim() : "## Design rules";
  const kept = block.split(/\n(?=### )/).filter((section) => !chosen.some((c) => section.includes(`${MARK}${c.id} `)));
  const next = [...kept, ...chosen.map((c) => `### ${c.title}\n\n${c.body.map((b) => `- ${b}`).join("\n")}\n<!-- ${MARK}${c.id} -->`)].join("\n\n");
  const managed = `${START}\n${next}\n${END}`;
  writeFileSync(file, from >= 0 && to > from ? existing.slice(0, from) + managed + existing.slice(to + END.length) : `${existing.trimEnd()}${existing ? "\n\n" : ""}${managed}\n`);
  return ["AGENTS.md"];
}
