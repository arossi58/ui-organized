import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isSource, listFiles, loadFile, NATIVE, readJson, STYLE, type SourceFile } from "./files.js";
import { nativeComponents, readNative, type Native } from "./native.js";
import { DEFINES } from "./rules.js";
import { buildTokenIndex, type TokenIndex } from "./tokens.js";

/** What the project is built with: the facts every design decision depends on. */
export interface Profile {
  root: string;
  frameworks: string[];
  platforms: string[];
  /** The design system in charge, most specific first. */
  systems: { id: string; label: string; version?: string }[];
  /** Behaviour-only libraries, which bring no look of their own. */
  headless: string[];
  styling: string[];
  icons: string[];
  /** Locally defined UI components by name, e.g. `Button` → `src/components/Button.tsx`. */
  components: Map<string, string[]>;
  /** Component names, most used first. */
  mostUsed: string[];
  /** Files that look like a theme or token definition in code. */
  themeFiles: string[];
  tokens: TokenIndex;
  figma: { urls: number; codeConnect: boolean };
  mcp: string[];
  rules: string[];
  storybook: boolean;
  rtl: boolean;
  motion: boolean;
  reducedMotion: boolean;
  native: Native;
  deps: Map<string, string>;
  files: SourceFile[];
}

const SYSTEMS: [id: string, label: string, dep: RegExp][] = [
  ["ui-organized", "UI Organized", /^@ui-organized\/(react|svelte|vue|angular)$/],
  ["mui", "MUI", /^@mui\/material$/],
  ["chakra", "Chakra UI", /^@chakra-ui\/(react|vue)$/],
  ["antd", "Ant Design", /^(antd|ant-design-vue|ng-zorro-antd)$/],
  ["mantine", "Mantine", /^@mantine\/core$/],
  ["radix-themes", "Radix Themes", /^@radix-ui\/themes$/],
  ["fluent", "Fluent UI", /^@fluentui\/(react-components|react|web-components)$/],
  ["carbon", "Carbon", /^(@carbon\/react|carbon-components-angular|@carbon\/web-components)$/],
  ["polaris", "Polaris", /^@shopify\/polaris$/],
  ["primer", "Primer", /^@primer\/react$/],
  ["angular-material", "Angular Material", /^@angular\/material$/],
  ["vuetify", "Vuetify", /^vuetify$/],
  ["prime", "Prime", /^prime(vue|react|ng)$/],
  ["heroui", "HeroUI", /^(@heroui\/react|@nextui-org\/react)$/],
  ["daisyui", "daisyUI", /^daisyui$/],
  ["bootstrap", "Bootstrap", /^(bootstrap|react-bootstrap)$/],
  ["rn-paper", "React Native Paper", /^react-native-paper$/],
  ["tamagui", "Tamagui", /^(tamagui|@tamagui\/core)$/],
  ["gluestack", "gluestack-ui", /^@gluestack-ui\//],
  ["ionic", "Ionic", /^@ionic\/(react|vue|angular)$/],
];
const HEADLESS = /^(@radix-ui\/react-|@base-ui\/react|@ark-ui\/|react-aria|@headlessui\/|bits-ui|reka-ui|@angular\/cdk|@zag-js\/react)/;
const FRAMEWORKS: [string, RegExp][] = [
  ["React", /^react$/], ["Vue", /^vue$/], ["Svelte", /^svelte$/], ["Angular", /^@angular\/core$/], ["Solid", /^solid-js$/],
  ["React Native", /^react-native$/], ["Expo", /^expo$/], ["Next.js", /^next$/], ["Nuxt", /^nuxt$/], ["SvelteKit", /^@sveltejs\/kit$/],
  ["Astro", /^astro$/], ["Remix", /^@remix-run\/react$/], ["Lit", /^lit$/],
];
const ICONS = /^(lucide-(react|vue-next|svelte|react-native)|lucide|@lucide\/.*|@tabler\/icons.*|@heroicons\/.*|@phosphor-icons\/.*|react-icons|@mui\/icons-material|@fortawesome\/.*|@radix-ui\/react-icons|@ng-icons\/.*|@expo\/vector-icons|@iconify\/.*)$/;
const PLATFORM_FILE: [string, RegExp][] = [
  ["Apple (Swift)", /\.swift$/], ["Android (Kotlin)", /\.kt$/], ["Flutter", /(^|\/)pubspec\.yaml$/],
];

export function buildProfile(root: string): Profile {
  const all = listFiles(root);
  const deps = new Map<string, string>();
  const packageDirs: string[] = [];
  for (const path of all) {
    if (basename(path) !== "package.json") continue;
    const pkg = readJson<Record<string, Record<string, string>> & { name?: string }>(join(root, path));
    if (!pkg) continue;
    packageDirs.push(dirname(path));
    for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
      for (const [name, version] of Object.entries(pkg[field] ?? {})) if (!deps.has(name)) deps.set(name, version);
    }
  }
  const files = all.filter(isSource).map((path) => loadFile(root, path)).filter((f): f is SourceFile => !!f);
  const names = [...deps.keys()];

  const systems: Profile["systems"] = [];
  const shadcn = all.find((p) => basename(p) === "components.json" && /ui\.shadcn\.com|"aliases"/.test(readFileSync(join(root, p), "utf8")));
  for (const [id, label, dep] of SYSTEMS) {
    const name = names.find((n) => dep.test(n));
    if (!name) continue;
    const version = installedVersion(root, name, packageDirs) ?? deps.get(name);
    systems.push({ id, label: `${label} (${name})`, ...(version ? { version } : {}) });
  }
  if (shadcn) systems.push({ id: "shadcn", label: "shadcn/ui (copied components)" });

  const uio = names.filter((n) => n.startsWith("@ui-organized/"));
  const tokens = buildTokenIndex(root, files, { libraries: uio, packageDirs, deps });

  const components = new Map<string, string[]>();
  for (const f of files) {
    if (!/\.(tsx|jsx|vue|svelte|dart|swift|kt)$/.test(f.ext)) continue;
    const base = basename(f.path, f.ext);
    const name = base === "index" ? basename(dirname(f.path)) : base;
    const pascal = name.replace(/(^|[-_.])(\w)/g, (_, _sep, c: string) => c.toUpperCase());
    // Lower-case route files (`page.tsx`) aren't components anyone reuses.
    if (/(^|\/)(components?|ui|design-system|widgets|primitives)\//i.test(f.path)) {
      components.set(pascal, [...(components.get(pascal) ?? []), f.path]);
    }
  }

  const uses = new Map<string, number>();
  for (const f of files) {
    for (const name of new Set([...f.text.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]!))) uses.set(name, (uses.get(name) ?? 0) + 1);
  }
  const declared = nativeComponents(files);
  for (const [name, paths] of declared.components) components.set(name, paths);
  for (const [name, n] of declared.uses) uses.set(name, n);
  const mostUsed = [...components.keys()].sort((a, b) => (uses.get(b) ?? 0) - (uses.get(a) ?? 0) || a.localeCompare(b));
  const themeFiles = files
    .filter((f) => !STYLE.has(f.ext) && DEFINES.test(f.path) && /#[0-9a-f]{6}|oklch|hsl|spacing|Color/i.test(f.text))
    .map((f) => f.path)
    .sort((a, b) => a.split("/").length - b.split("/").length);

  const has = (re: RegExp): boolean => files.some((f) => re.test(f.text));
  const frameworks = FRAMEWORKS.filter(([, re]) => names.some((n) => re.test(n))).map(([label]) => label);
  const platforms = PLATFORM_FILE.filter(([, re]) => all.some((p) => re.test(p))).map(([label]) => label);
  if (names.includes("react-native")) platforms.push("React Native");
  if (names.some((n) => /^(electron|@tauri-apps\/api)$/.test(n))) platforms.push("Desktop shell (Electron or Tauri)");
  if (names.some((n) => /^@capacitor\/core$/.test(n))) platforms.push("Mobile web shell (Capacitor)");
  if (files.some((f) => STYLE.has(f.ext) || f.ext === ".html" || /\.(tsx|jsx|vue|svelte)$/.test(f.ext)) && !(names.includes("react-native") && !names.includes("react-dom"))) {
    platforms.unshift("Web");
  }

  const native = readNative(root, all, files);
  frameworks.push(...native.ui);

  const styling: string[] = [];
  if (names.some((n) => /^(tailwindcss|@tailwindcss\/.*|nativewind)$/.test(n))) styling.push("Tailwind");
  if (all.some((p) => /\.module\.(css|scss)$/.test(p))) styling.push("CSS Modules");
  if (names.some((n) => /^(styled-components|@emotion\/(styled|react))$/.test(n))) styling.push("CSS-in-JS");
  if (names.some((n) => /^@(vanilla-extract\/css|pandacss\/dev|stylexjs\/stylex)$/.test(n))) styling.push("Typed CSS");
  if (all.some((p) => p.endsWith(".scss") && !p.includes(".module."))) styling.push("SCSS");
  if (!styling.length && files.some((f) => f.ext === ".css")) styling.push("Plain CSS");
  if (has(/StyleSheet\.create/)) styling.push("StyleSheet");

  const mcp = [".mcp.json", ".cursor/mcp.json", ".vscode/mcp.json"].flatMap((p) => {
    const config = readJson<{ mcpServers?: object; servers?: object }>(join(root, p));
    return Object.keys(config?.mcpServers ?? config?.servers ?? {});
  });
  const rules = [
    ...["AGENTS.md", "CLAUDE.md", ".cursorrules", "DESIGN.md"].filter((p) => existsSync(join(root, p))),
    // Listed whether or not git tracks them; listFiles leaves dot-directories out.
    ...ruleFiles(root),
  ];
  const figmaUrls = new Set<string>();
  for (const f of files) for (const m of f.raw.matchAll(/figma\.com\/(?:design|file)\/[\w-]+/g)) figmaUrls.add(m[0]);

  return {
    root,
    frameworks,
    platforms,
    systems,
    headless: [...new Set(names.filter((n) => HEADLESS.test(n)).map((n) => (n.startsWith("@radix-ui/react-") ? "Radix primitives" : n)))],
    styling,
    icons: names.filter((n) => ICONS.test(n)),
    components,
    mostUsed,
    themeFiles,
    tokens,
    figma: { urls: figmaUrls.size, codeConnect: names.includes("@figma/code-connect") || existsSync(join(root, "figma.config.json")) },
    mcp: [...new Set(mcp)],
    rules,
    storybook: names.some((n) => /^@?storybook/.test(n)),
    rtl: has(/dir=["']rtl|\[dir=["']?rtl|:dir\(rtl/) || names.some((n) => /rtl/.test(n)),
    motion: has(/@keyframes|\btransition(?:-property)?:|\banimate-|\banimation:|framer-motion|withAnimation|\.animation\(|AnimatedBuilder|animate\w*AsState/),
    reducedMotion: has(/prefers-reduced-motion|motion-reduce:|motion-safe:|useReducedMotion|isReduceMotionEnabled|\breducedMotion\s*[=:]\s*\{?["'](?:user|always)|accessibilityReduceMotion|disableAnimations/),
    native,
    deps,
    files,
  };
}

/** Design rule files already written, so a new one isn't a repeat. */
export function ruleFiles(root: string): string[] {
  return listDir(root, ".claude/rules").concat(listDir(root, ".cursor/rules"));
}

function listDir(root: string, dir: string): string[] {
  if (!existsSync(join(root, dir))) return [];
  // listFiles skips .claude, so walk it here. Depth is a couple of folders at most.
  return readRecursive(join(root, dir)).map((p) => `${dir}/${p}`);
}

function readRecursive(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? readRecursive(join(dir, e.name), `${prefix}${e.name}/`) : /\.mdc?$/.test(e.name) ? [`${prefix}${e.name}`] : [],
  );
}

function installedVersion(root: string, name: string, dirs: string[]): string | undefined {
  for (const dir of ["", ...dirs]) {
    const version = readJson<{ version?: string }>(join(root, dir, "node_modules", name, "package.json"))?.version;
    if (version) return version;
  }
  return undefined;
}

const list = (items: string[], max = 8): string =>
  items.length ? items.slice(0, max).join(", ") + (items.length > max ? ` +${items.length - max} more` : "") : "none";

/** Whose rules apply. A cross-platform app answers to both. */
function guidelines(p: Profile): string[] {
  const both = p.platforms.some((x) => /React Native|Flutter|Capacitor/.test(x));
  return [
    ...(both || p.platforms.includes("Apple (Swift)") ? ["Apple's Human Interface Guidelines (guide ios <topic>)"] : []),
    ...(both || p.platforms.includes("Android (Kotlin)") ? ["Material Design 3 (guide android <topic>)"] : []),
  ];
}

/** The profile in about fifteen lines, since it opens almost every task. */
export function formatProfile(p: Profile): string {
  const families = new Map<string, number>();
  for (const name of p.tokens.tokens.keys()) {
    const family = /^--[A-Za-z]+(?:-[a-z]+)?/.exec(name)?.[0] ?? name;
    families.set(family, (families.get(family) ?? 0) + 1);
  }
  const top = [...families].sort((a, b) => b[1] - a[1]).filter(([, n]) => n > 1).slice(0, 14).map(([f, n]) => `${f}-* (${n})`);
  const system = p.systems.length ? p.systems.map((s) => s.label + (s.version ? ` ${s.version}` : "")).join("; ") : "none detected; treat the project's own components and tokens as the system";
  const darkInCode = p.files.some((f) => p.themeFiles.includes(f.path) && /\bdark\b/i.test(f.text));
  const lines = [
    `System:     ${system}`,
    `Platforms:  ${list(p.platforms)}`,
    `Framework:  ${list(p.frameworks)}`,
    ...(p.native.targets.length ? [`Targets:    ${p.native.targets.join(", ")}`] : []),
    ...(guidelines(p).length ? [`Guidelines: ${guidelines(p).join("; ")}. Open the page before choosing navigation, a control or a size`] : []),
    `Styling:    ${list(p.styling)}`,
    ...(p.headless.length ? [`Headless:   ${list(p.headless, 4)}`] : []),
    `Icons:      ${list(p.icons, 4)}`,
    `Components: ${p.components.size ? `${p.components.size} local: most used ${list(p.mostUsed, 20)}` : "none local"}`,
    `Tokens:     ${p.tokens.tokens.size} from ${list(p.tokens.sources, 5)}`,
    ...(top.length ? [`            ${top.join(", ")}`] : []),
    ...(p.native.colors.total ? [`Colours:    ${p.native.colors.total} in the asset catalogue${p.native.colors.noDark.length ? `, ${p.native.colors.noDark.length} with no dark version: ${list(p.native.colors.noDark, 6)}` : ", all with a dark version"}`] : []),
    ...(p.themeFiles.length && p.tokens.tokens.size < 40 ? [`Theme code: ${list(p.themeFiles, 4)}`] : []),
    `Modes:      ${p.tokens.modes.length < 2 && p.tokens.tokens.size < 40 ? (p.themeFiles.length ? `not in CSS; read the theme code${darkInCode ? ", which has a dark mode" : ""}` : "none found") : list(p.tokens.modes.map((m) => m.name), 8)}`,
    `Figma:      ${p.figma.urls} linked file(s)${p.figma.codeConnect ? ", Code Connect set up" : ""}`,
    `MCP:        ${list(p.mcp)}`,
    `Rules:      ${list(p.rules, 12)}`,
    `Also:       ${[p.storybook && "Storybook", p.rtl && "RTL", p.reducedMotion ? "handles reduced motion" : p.motion && "animates without handling reduced motion"].filter(Boolean).join(", ") || "nothing else of note"}`,
  ];
  if (p.tokens.unresolved.length) lines.push(`Warning:    ${list(p.tokens.unresolved, 4)} not installed, so tokens may be missing. Install dependencies first.`);
  if (p.files.some((f) => NATIVE.has(f.ext))) lines.push("Note:       token values are read from CSS only. For Swift, Kotlin and Dart, read the theme file yourself.");
  return lines.join("\n");
}
