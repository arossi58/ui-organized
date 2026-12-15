import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { modeSwitchSnippet, type ModeGroup } from "@ui-organized/tokens/theme-document";
import type { BundleFont, IconSettings } from "./bundle.js";
import {
  display,
  findInstalled,
  installCommand,
  LIBRARIES,
  versionOf,
  type Framework,
  type Project,
} from "./project.js";
import {
  angularStylesInOrder,
  fileImporting,
  fileImportingFrom,
  importsInOrder,
  sourceFiles,
} from "./done.js";
import { pageFile } from "./page.js";
import { SETUP, THEME_NOTE, type IconLibrary } from "./setup.js";

/**
 * What the CLI can't do for you, per library.
 *
 * Import sites differ by framework and the head is not ours to edit, so this
 * prints the lines rather than guessing where they go. They follow Get started
 * (see `setup.ts`): the token baseline first, each library's own stylesheet,
 * the Angular CLI's `angular.json` instead of imports, and each library's own
 * icon provider. They used to be React's whatever the project was.
 */

/** The mode a theme was exported with, from its theme.css header. */
export type DefaultMode = "light" | "dark" | "system";

export interface StepsInput {
  project: Project;
  framework: Framework;
  themeCssPath: string;
  /**
   * Which mode the page should pin. Defaults to light, which is what an
   * unreadable header most likely meant.
   */
  defaultMode?: DefaultMode;
  /** Where icons.ts was written, when the bundle has one. */
  iconsTsPath?: string;
  icons?: IconSettings;
  fonts: BundleFont[];
  /**
   * The theme's mode groups, when it has more than Light and Dark. A
   * Light/Dark theme gets `modeStep`'s data-theme pin instead.
   */
  modes?: readonly ModeGroup[];
  /**
   * The page whose head `uiorg theme sync` writes, when it has the markers.
   * Its font links and mode attributes are then done, not steps.
   */
  headPage?: string;
}

/**
 * What's left to do, one string per step (a sentence, then code indented six
 * spaces), and what the project already has, one line each.
 *
 * A step is only ever moved to `done` on positive evidence (see `done.ts`);
 * anything that can't be confirmed is printed as a step.
 */
export interface Steps {
  todo: string[];
  done: string[];
}

export function nextSteps(input: StepsInput): Steps {
  const { project, framework, icons, fonts, modes, headPage, iconsTsPath } = input;
  const todo: string[] = [];
  const done: string[] = [];
  const files = sourceFiles(project);

  const styled = stylesheetsDone(input);
  if (styled) done.push(styled);
  else todo.push(stylesheetStep(input));

  if (headPage) {
    done.push(`Font links and the mode on <html>, in ${headPage}: uiorg theme sync writes them`);
  } else if (modes) {
    // A theme with mode groups gets one attribute per group, data-theme (the
    // colour group) among them, in place of the Light/Dark pin.
    const { html, js } = modeSwitchSnippet(modes);
    todo.push(
      `Pick the modes with one attribute per group, on <html> or on any element for that part of the page.\n` +
        `    Without one, a group takes its default:\n` +
        code([...html.split("\n").slice(1), "", ...js.split("\n")]),
    );
  } else {
    todo.push(modeStep(input));
  }

  const pkg = icons ? SETUP[framework].iconPackages[icons.library as IconLibrary] : undefined;
  // No adapter for the theme's set: a warning above says so, and a step here
  // would name a subpath that doesn't exist.
  if (icons && pkg) {
    const subpath = `${LIBRARIES[framework]}/icons/${icons.library}`;
    const registered = fileImporting(files, subpath);
    // Listed in package.json isn't installed: `create --no-install` writes the
    // dependency and stops, and this used to call that installed.
    const listed = Boolean(project.dependencies[pkg]);
    const installed = listed && findInstalled(project.root, pkg) !== undefined;
    if (registered && installed) {
      done.push(`${pkg} installed, and registered in ${display(project, registered)}`);
    } else if (registered && listed) {
      todo.push(
        `Install the dependencies. ${pkg} is in package.json and registered in ${display(project, registered)},\n` +
          `    but not installed yet:\n` +
          code([`${project.packageManager} install`]),
      );
    } else {
      const where =
        framework === "angular" && project.angularJson
          ? ` (${entryName(project) ?? "src/main.ts"})`
          : "";
      todo.push(
        `Install the icon set, and register it at your app entry${where}. ${LIBRARIES[framework]} imports none itself:\n` +
          code([
            ...(installed
              ? []
              : listed
                ? [`${project.packageManager} install`]
                : [installCommand(project, `${pkg}${ngIconsPin(project, framework)}`)]),
            `import '${subpath}'`,
          ]),
      );
    }

    const reader = iconsTsPath ? fileImportingFrom(files, "iconConfig", iconsTsPath) : undefined;
    if (reader && iconsTsPath) {
      const provider = framework === "angular" ? "provideIconConfig" : "IconProvider";
      done.push(
        `${provider} reads ${display(project, iconsTsPath)}, in ${display(project, reader)}`,
      );
    } else {
      todo.push(providerStep(input, icons));
    }
  }

  if (fonts.length > 0 && !headPage) {
    todo.push(
      `Add the font links to your document head — a stylesheet can name a\n` +
        `    typeface but not efficiently load one:\n` +
        code([
          `<link rel="preconnect" href="https://fonts.googleapis.com">`,
          `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
          ...fonts.map((f) => `<link rel="stylesheet" href="${f.href}">`),
        ]),
    );
  }
  return { todo, done };
}

/** "Stylesheets imported in order, in <entry>", when they are. */
function stylesheetsDone({ project, framework, themeCssPath }: StepsInput): string | undefined {
  const paths = SETUP[framework].stylesheets.map((s) => s.path);
  if (framework === "angular" && project.angularJson) {
    return angularStylesInOrder(project.angularJson, [...paths, display(project, themeCssPath)])
      ? `Stylesheets listed in order, in ${display(project, project.angularJson)}`
      : undefined;
  }
  return project.entry &&
    importsInOrder(project.entry, [...paths, importSpecifier(project, themeCssPath)])
    ? `Stylesheets imported in order, in ${display(project, project.entry)}`
    : undefined;
}

const ORDER =
  "    Order matters: theme.css and @ui-organized/tokens/variables.css both declare on :root,\n" +
  "    and that tie goes to whichever loads last.";

function stylesheetStep({ project, framework, themeCssPath }: StepsInput): string {
  const { addOns } = SETUP[framework];
  // The opt-in packages this project installs, after the library's own sheets
  // and before the theme, which stays last so it wins.
  const stylesheets = [
    ...SETUP[framework].stylesheets,
    ...addOns.filter((a) => project.dependencies[a.pkg]),
  ];
  const tokens = project.dependencies["@ui-organized/tokens"]
    ? ""
    : `\n    The baseline is its own package: ${installCommand(project, "@ui-organized/tokens")}`;

  // The Angular CLI takes global stylesheets in angular.json, not as imports.
  if (framework === "angular" && project.angularJson) {
    const { app, own } = angularStyles(project.angularJson);
    const theme = display(project, themeCssPath);
    const listed = new Set(stylesheets.map((s) => s.path));
    const styles = [
      ...stylesheets.map((s) => s.path),
      theme,
      ...own.filter((s) => s !== theme && !listed.has(s)),
    ];
    return (
      `Add the stylesheets to angular.json, under projects › ${app ?? "your app"} › architect › build › options, in this order:\n` +
      code([
        '"styles": [',
        ...styles.map((s, i) => `  ${JSON.stringify(s)}${i < styles.length - 1 ? "," : ""}`),
        "]",
      ]) +
      `\n${ORDER}${tokens}`
    );
  }

  const lines = [
    ...stylesheets.map((s) => [`import '${s.path}'`, s.note]),
    [`import '${importSpecifier(project, themeCssPath)}'`, THEME_NOTE],
  ];
  const width = Math.max(...lines.map(([line]) => line!.length)) + 2;
  return (
    `Import the stylesheets at your app entry${project.entry ? ` (${display(project, project.entry)})` : ""}, in this order:\n` +
    code(lines.map(([line, note], i) => `${line!.padEnd(width)}// ${i + 1}. ${note}`)) +
    `\n${ORDER}${tokens}`
  );
}

/**
 * Pin the mode on the page's root element.
 *
 * The token baseline reads a page with no `data-theme` as dark (see
 * `:root:not([data-theme])` in @ui-organized/tokens/variables.css), so a light
 * theme on an unpinned page put inverse sections in the wrong palette:
 * light-on-light. A theme exported to follow the system setting is the
 * exception: it styles the unpinned page itself, and pinning would stop it
 * following.
 */
function modeStep({ project, framework, defaultMode = "light" }: StepsInput): string {
  const page = pageFile(project, framework);
  if (defaultMode === "system") {
    return (
      `Leave data-theme off your page's root element (${page}): this theme follows the
` +
      `    reader's system setting, and a pinned mode would stop it. To force a mode at runtime:
` +
      code([`document.documentElement.setAttribute('data-theme', 'dark')`])
    );
  }
  const other = defaultMode === "light" ? "dark" : "light";
  return (
    `Pin the theme's default mode on your page's root element, in ${page}:
` +
    code([`<html lang="en" data-theme="${defaultMode}">`]) +
    `
    To switch modes at runtime, use document.documentElement.setAttribute('data-theme', '${other}').`
  );
}

/**
 * The theme's icon settings, as this library's provider takes them.
 *
 * With an `icons.ts` written, every library imports its `iconConfig`, so a
 * re-exported theme changes the settings without touching the provider. Only a
 * bundle without one gets the values spelled out as props.
 */
function providerStep(
  { project, framework, iconsTsPath }: StepsInput,
  icons: IconSettings,
): string {
  const from = (file?: string): string =>
    iconsTsPath ? moduleSpecifier(project, file ?? project.entry, iconsTsPath) : "";
  switch (framework) {
    case "react":
      return iconsTsPath
        ? `Wrap your app in IconProvider, with the settings icons.ts exports:\n` +
            code([
              `import { IconProvider } from '@ui-organized/react'`,
              `import { iconConfig } from '${from()}'`,
              "",
              "<IconProvider {...iconConfig}>",
              "  <App />",
              "</IconProvider>",
            ])
        : `Wrap your app in IconProvider, with the theme's icon settings:\n` +
            code([
              `import { IconProvider } from '@ui-organized/react'`,
              "",
              ...jsxProvider(icons, "<App />"),
            ]);
    case "svelte":
      return iconsTsPath
        ? `Wrap your app in IconProvider, with the settings icons.ts exports:\n` +
            code([
              `<script lang="ts">`,
              `  import { IconProvider } from '@ui-organized/svelte'`,
              `  import { iconConfig } from '${from()}'`,
              `</script>`,
              "",
              "<IconProvider {...iconConfig}>",
              "  <!-- the rest of your app -->",
              "</IconProvider>",
            ])
        : `Wrap your app in IconProvider, with the theme's icon settings:\n` +
            code([
              `<script lang="ts">`,
              `  import { IconProvider } from '@ui-organized/svelte'`,
              `</script>`,
              "",
              ...jsxProvider(icons, "<!-- the rest of your app -->"),
            ]);
    case "vue": {
      // icon-style, not style: Vue reserves `style` for inline CSS, so the
      // config can't be spread with v-bind; each field is bound by name.
      const props = iconsTsPath
        ? [
            `:library="iconConfig.library"`,
            `:icon-style="iconConfig.style"`,
            `:stroke-adjustment="iconConfig.strokeAdjustment"`,
            `:base-size="iconConfig.baseSize"`,
            `:base-stroke="iconConfig.baseStroke"`,
          ]
        : [
            `library="${icons.library}"`,
            ...(icons.style !== undefined ? [`icon-style="${icons.style}"`] : []),
            ...(icons.strokeAdjustment ? ["stroke-adjustment"] : []),
            ...(icons.baseSize !== undefined ? [`:base-size="${icons.baseSize}"`] : []),
            ...(icons.baseStroke !== undefined ? [`:base-stroke="${icons.baseStroke}"`] : []),
          ];
      return (
        `Wrap your app in IconProvider, with the ${iconsTsPath ? "settings icons.ts exports" : "theme's icon settings"}.\n` +
        `    Vue reserves \`style\`, so the prop is icon-style:\n` +
        code([
          `<script setup lang="ts">`,
          `import { IconProvider } from '@ui-organized/vue'`,
          ...(iconsTsPath ? [`import { iconConfig } from '${from()}'`] : []),
          `</script>`,
          "",
          "<template>",
          "  <IconProvider",
          ...props.map((p) => `    ${p}`),
          "  >",
          "    <!-- the rest of your app -->",
          "  </IconProvider>",
          "</template>",
        ])
      );
    }
    case "angular": {
      const config = join(project.root, "src", "app", "app.config.ts");
      const hasConfig = project.angularJson !== undefined && existsSync(config);
      const where = project.angularJson
        ? `the providers in ${hasConfig ? display(project, config) : "your app config"}`
        : "bootstrapApplication's providers";
      if (iconsTsPath) {
        return (
          `Provide the settings icons.ts exports, in ${where}:\n` +
          code([
            `import { provideIconConfig } from '@ui-organized/angular'`,
            `import { iconConfig } from '${from(hasConfig ? config : undefined)}'`,
            "",
            "provideIconConfig(iconConfig),",
          ])
        );
      }
      return (
        `Provide the theme's icon settings, in ${where}:\n` +
        code([
          `import { provideIconConfig } from '@ui-organized/angular'`,
          "",
          "provideIconConfig({",
          `  library: '${icons.library}',`,
          ...(icons.style !== undefined ? [`  style: '${icons.style}',`] : []),
          ...(icons.strokeAdjustment !== undefined
            ? [`  strokeAdjustment: ${icons.strokeAdjustment},`]
            : []),
          ...(icons.baseSize !== undefined ? [`  baseSize: ${icons.baseSize},`] : []),
          ...(icons.baseStroke !== undefined ? [`  baseStroke: ${icons.baseStroke},`] : []),
          "}),",
        ])
      );
    }
  }
}

/** `<IconProvider …>` in JSX attribute syntax, which React and Svelte share. */
function jsxProvider(icons: IconSettings, child: string): string[] {
  const props = [
    `library="${icons.library}"`,
    ...(icons.style !== undefined ? [`style="${icons.style}"`] : []),
    // Off is the default, and a bare attribute means on.
    ...(icons.strokeAdjustment ? ["strokeAdjustment"] : []),
    ...(icons.baseSize !== undefined ? [`baseSize={${icons.baseSize}}`] : []),
    ...(icons.baseStroke !== undefined ? [`baseStroke={${icons.baseStroke}}`] : []),
  ];
  return ["<IconProvider", ...props.map((p) => `  ${p}`), ">", `  ${child}`, "</IconProvider>"];
}

/**
 * The project's own global stylesheets from angular.json, to keep after the
 * theme, and the app's name for the path to them. Without a readable file,
 * the `ng new` default.
 */
function angularStyles(path: string): { app?: string; own: string[] } {
  try {
    const workspace = JSON.parse(readFileSync(path, "utf8")) as {
      projects?: Record<string, { architect?: { build?: { options?: { styles?: unknown } } } }>;
    };
    for (const [app, config] of Object.entries(workspace.projects ?? {})) {
      const styles = config.architect?.build?.options?.styles;
      if (!Array.isArray(styles)) continue;
      const ours = new Set(
        [...SETUP.angular.stylesheets, ...SETUP.angular.addOns].map((s) => s.path),
      );
      // An object entry ({ input, bundleName }) is somebody's deliberate setup; name its input.
      const own = styles
        .map((s: unknown) => (typeof s === "string" ? s : (s as { input?: unknown })?.input))
        .filter((s): s is string => typeof s === "string" && !ours.has(s));
      return { app, own };
    }
  } catch {
    // Unreadable: fall through to the default.
  }
  return { own: ["src/styles.css"] };
}

/**
 * `@34` on Angular 21. @ng-icons 35 and later need Angular 22, so on 21 an
 * unpinned install stops with ERESOLVE (Get started says the same).
 */
function ngIconsPin(project: Project, framework: Framework): string {
  if (framework !== "angular") return "";
  const major = /\d+/.exec(versionOf(project, "@angular/core") ?? "")?.[0];
  return major === "21" ? "@34" : "";
}

function entryName(project: Project): string | undefined {
  return project.entry ? display(project, project.entry) : undefined;
}

/** Lines of code, indented under the step's sentence. */
function code(lines: string[]): string {
  return lines.map((line) => (line ? `      ${line}` : "")).join("\n");
}

/** How the entry module would import a file we just wrote. */
function importSpecifier(project: Project, path: string): string {
  return specifierFrom(project, project.entry, path);
}

/** How `from` would import the TypeScript module at `path`: no extension. */
function moduleSpecifier(project: Project, from: string | undefined, path: string): string {
  return specifierFrom(project, from, path).replace(/\.ts$/, "");
}

function specifierFrom(project: Project, from: string | undefined, path: string): string {
  if (!from) return `./${display(project, path)}`;
  const rel = relative(from.replace(/[^/\\]+$/, ""), path)
    .split(/[\\/]/)
    .join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
}
