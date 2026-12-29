import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { commit, describeWrite, planApply, planWrite } from "./apply.js";
import {
  BundleError,
  FONTS_TS,
  loadBundle,
  parseFonts,
  readDefaultMode,
  readIconSettings,
  type BundleFont,
} from "./bundle.js";
import {
  checkCascade,
  checkChartTokens,
  checkFontsPresent,
  checkFontWeights,
  checkIconAdapter,
  checkInverseTone,
  checkTokenCoverage,
  targetFramework,
  type Finding,
} from "./checks.js";
import { CreateUsageError, runCreate } from "./create.js";
import { commitInit, describePin, InitError, planInit } from "./init.js";
import { MergeUsageError, runMerge } from "./merge.js";
import { ModeArgError, prepareTheme, type PreparedTheme } from "./modes.js";
import { nextSteps } from "./next-steps.js";
import { bold, dim, green, report, yellow } from "./output.js";
import { markedPage } from "./page.js";
import { presetLines, presetNames } from "./presets.js";
import { display, FRAMEWORKS, inspectProject, LABELS, LIBRARIES, type Framework } from "./project.js";
import { pageForTheme, runSync, SyncUsageError } from "./sync.js";

/** For `uiorg create` (and the starter gate, which renders the minimal variant itself). */
export {
  readManifest,
  renderTemplate,
  stripBlocks,
  TemplateError,
  type RenderOptions,
  type TemplateExtra,
  type TemplateManifest,
} from "./template.js";

/**
 * `uiorg` — apply a UI Organized theme bundle, and check it actually works.
 *
 * The copying is the trivial part. What earns a command is validating at the
 * moment of application: whether the theme covers what the components read,
 * whether the fonts it names can load, whether the weights it asks for exist,
 * and whether something later in the cascade will quietly override it. Every
 * one of those failed silently before this existed.
 */

const usage = () => `uiorg — UI Organized command line

Usage
  uiorg create [dir]            A new app from a starter, UI Organized set up
  uiorg theme <bundle>          Apply a theme bundle (.zip, or an unzipped folder)
  uiorg theme <name>            Apply a pre-made theme: ${presetNames()}
  uiorg theme list              What each pre-made theme looks like
  uiorg theme <bundle> --check  Report only; write nothing
  uiorg theme merge <a> <b> [<c> …] --group <id>
                                Merge themes into one, each a mode of a new group
  uiorg theme sync              Write the theme's font links and mode into the
                                page between its uiorg:head markers
  uiorg init                    Set up AI agents: rules plus the MCP server
  uiorg init --check            Report only; write nothing

Options
  --out <dir>     Where to write, relative to the project. Default: beside the
                  theme.css the app imports, else src/styles/. Required when
                  there are several and none, or more than one, is imported
  --modes <list>  (theme) Keep only these modes, as group:mode, comma-separated:
                  --modes brand:acme,theme:light,dark. A group not named keeps
                  every mode; a mode id only one group has needs no group:
  --default <list>
                  (theme) Each group's default mode, the one a page gets
                  without the attribute: --default brand:globex,theme:dark
  --dry-run       Alias for --check
  --force         (theme) Apply despite blocking findings or uncommitted
                  changes. Exits 1 anyway when a check blocked
  --offline       Skip the Google Fonts weight verification (no network)
  --cwd <dir>     Treat <dir> as the project root. Default: the current directory
  --framework <f> react, svelte, vue or angular. Needed only when package.json
                  lists more than one UI Organized library, or (theme) none
  --cursor        (init) Write Cursor's files even without a .cursor/ directory
  -h, --help      Show this
  -v, --version   Show the version

Create options
  --framework <f> react, svelte, vue or angular. Asked for on a terminal
  --with <list>   Extras to include: table, charts, blocks. Asked for on a
                  terminal; otherwise none
  --theme <theme> The theme to start with: a pre-made one by name, or a theme
                  bundle. Asked for on a terminal; otherwise default
  --agents        Set up AI agents too (uiorg init)
  --no-install    Write the files only
  -y, --yes       Ask nothing: my-app, the default theme and no
                  extras, unless --theme and --with say

Merge options
  --group <id>    The new group's id, which names its attribute: brand gives
                  data-brand. Required
  --group-name <name>
                  Its display name. Default: the id, capitalised
  --names <list>  One name per theme, in order: --names Acme,Globex. Each mode's
                  id is its name in lower case. Default: each theme's own name
  --out <dir>     The folder to write. Default: ./<ids>-theme
  --force         Write into a folder that isn't empty

Examples
  npm create @ui-organized@latest
  npx @ui-organized/cli create my-app --framework vue --with table
  npx @ui-organized/cli theme ~/Downloads/my-theme.zip
  npx @ui-organized/cli theme soft
  npx @ui-organized/cli theme ./my-theme --dry-run
  npx @ui-organized/cli theme ~/Downloads/my-theme.zip --out src/theme
  npx @ui-organized/cli theme merge acme-theme.zip globex-theme.zip --group brand
  npx @ui-organized/cli theme sync
  npx @ui-organized/cli theme ./acme-globex-theme --default brand:globex
  npx @ui-organized/cli init
`;

/**
 * Read from package.json rather than hardcoded.
 *
 * A literal here drifts the moment Changesets bumps the version: 0.2.0 shipped
 * reporting `0.1.0`, because nothing connects a constant to the file that
 * actually defines the version. Both bundles live in `dist/`, so package.json is
 * one level up, and npm always includes it in the tarball.
 */
function version(): string {
  try {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version?: string };
    return pkg.version ?? "unknown";
  } catch {
    return "unknown";
  }
}

interface Options {
  bundle?: string;
  out?: string;
  modes: string[];
  defaults: string[];
  check: boolean;
  force: boolean;
  offline: boolean;
  cwd: string;
  framework?: Framework;
}

/**
 * A usage mistake: the one line that says what's wrong, and where the rest is.
 * The whole help screen used to follow it, which buried that line.
 */
function usageError(message: string): number {
  process.stderr.write(`${message}\nRun uiorg --help for every command and option.\n`);
  return 2;
}

export async function run(argv: string[]): Promise<number> {
  // Asking for help is a success; being given nothing to do is not. The two used
  // to share an exit code, which meant a CLI that ran but did nothing was
  // indistinguishable from one working correctly — exactly what made the
  // symlink bug read as caller error for as long as it did.
  if (argv.length === 0) {
    process.stderr.write(`${usage()}\n`);
    return 2;
  }
  if (argv[0] === "-h" || argv[0] === "--help") {
    process.stdout.write(usage());
    return 0;
  }
  if (argv[0] === "-v" || argv[0] === "--version") {
    process.stdout.write(`${version()}\n`);
    return 0;
  }

  const [command, ...rest] = argv;
  if (command === "init") return runInit(rest);
  if (command === "create") {
    try {
      return await runCreate(rest, run);
    } catch (error) {
      if (!(error instanceof CreateUsageError)) throw error;
      return usageError(error.message);
    }
  }
  if (command !== "theme") {
    return usageError(`Unknown command "${command}".`);
  }

  // As with sync: a bundle folder called list is the likelier meaning.
  if (rest[0] === "list" && !existsSync("list")) {
    if (rest.length > 1) return usageError(`Unexpected "${rest[1]}" after theme list.`);
    process.stdout.write(
      `\n${bold("Pre-made themes")}\n` +
        presetLines(({ id }) => id)
          .map((line) => `  ${line}\n`)
          .join("") +
        `\nApply one with uiorg theme <name>, or change it first in the Theme Builder:\n` +
        `  https://uiorganized.com/tools/theme-builder\n\n`,
    );
    return 0;
  }

  if (rest[0] === "sync") {
    // As with merge: a bundle folder called sync is the likelier meaning when
    // the project has no markers to sync into.
    if (existsSync("sync") && statSync("sync").isDirectory()) {
      process.stderr.write(
        `"sync" is both a command and a path here. To apply the bundle at ./sync, run:\n` +
          `  uiorg theme ./sync\n`,
      );
      return 2;
    }
    try {
      return runSync(rest.slice(1));
    } catch (error) {
      if (!(error instanceof SyncUsageError)) throw error;
      return usageError(error.message);
    }
  }

  if (rest[0] === "merge") {
    // A bundle folder that happens to be called merge: without --group, that is
    // the likelier meaning, and merge would only fail on the missing option.
    if (existsSync("merge") && !rest.includes("--group")) {
      process.stderr.write(
        `"merge" is both a command and a path here. To apply the bundle at ./merge, run:\n` +
          `  uiorg theme ./merge\n` +
          `To merge themes, pass --group.\n`,
      );
      return 2;
    }
    try {
      return await runMerge(rest.slice(1));
    } catch (error) {
      if (!(error instanceof MergeUsageError)) throw error;
      return usageError(error.message);
    }
  }

  let options: Options;
  try {
    options = parseOptions(rest);
  } catch (error) {
    return usageError((error as Error).message);
  }

  if (!options.bundle) {
    return usageError(`Which theme? Pass the zip you exported, or a pre-made theme: ${presetNames()}.`);
  }

  return applyTheme(options);
}

/** The value after an option, or a usage error naming the option. */
function valueAfter(args: string[], i: number, name: string): string {
  const value = args[i + 1];
  if (!value) throw new Error(`${name} needs a value.`);
  return value;
}

function parseOptions(args: string[]): Options {
  const options: Options = {
    modes: [],
    defaults: [],
    check: false,
    force: false,
    offline: false,
    cwd: process.cwd(),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const takeValue = (name: string): string => valueAfter(args, i++, name);

    if (arg === "--check" || arg === "--dry-run") options.check = true;
    else if (arg === "--force") options.force = true;
    else if (arg === "--offline") options.offline = true;
    else if (arg === "--out") options.out = takeValue("--out");
    else if (arg === "--modes") options.modes.push(takeValue("--modes"));
    else if (arg === "--default") options.defaults.push(takeValue("--default"));
    else if (arg === "--cwd") options.cwd = takeValue("--cwd");
    else if (arg === "--framework") options.framework = frameworkOption(takeValue("--framework"));
    else if (arg.startsWith("-")) throw new Error(`Unknown option "${arg}".`);
    else if (options.bundle) throw new Error(`Unexpected extra argument "${arg}".`);
    else options.bundle = arg;
  }

  return options;
}

function frameworkOption(value: string): Framework {
  if (!(FRAMEWORKS as string[]).includes(value)) {
    throw new Error(`Unknown --framework "${value}". Use one of: ${FRAMEWORKS.join(", ")}.`);
  }
  return value as Framework;
}

function runInit(args: string[]): number {
  const options: { cwd: string; check: boolean; cursor: boolean; framework?: string } = {
    cwd: process.cwd(),
    check: false,
    cursor: false,
  };
  try {
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]!;
      if (arg === "--check" || arg === "--dry-run") options.check = true;
      else if (arg === "--cursor") options.cursor = true;
      // A missing value used to fall through to "Unknown option", which names
      // the one option that does exist.
      else if (arg === "--cwd") options.cwd = valueAfter(args, i++, "--cwd");
      else if (arg === "--framework") options.framework = valueAfter(args, i++, "--framework");
      else throw new Error(`Unknown option "${arg}" for init.`);
    }
  } catch (error) {
    return usageError((error as Error).message);
  }

  let plan;
  try {
    plan = planInit(options);
  } catch (error) {
    if (error instanceof InitError) {
      process.stderr.write(`✗ ${error.message}\n`);
      return 1;
    }
    throw error;
  }

  const from = plan.packages.some((dir) => dir !== ".") ? ` in ${plan.packages.join(", ")}` : "";
  process.stdout.write(`\n${bold("UI Organized")} — AI agent setup\n\n`);
  process.stdout.write(`  ${dim(`${LIBRARIES[plan.framework]} ${plan.version}${from}; ${describePin(plan)}`)}\n\n`);
  for (const write of plan.writes) process.stdout.write(`  ${write.status.padEnd(9)} ${write.path}\n`);

  if (options.check) {
    process.stdout.write(`\n${dim("Nothing written (--check).")}\n\n`);
    return 0;
  }

  commitInit(options.cwd, plan.writes);
  // As with theme: a repeat run that changed nothing has nothing to restart for.
  if (plan.writes.every((write) => write.status === "unchanged")) {
    process.stdout.write(`\n${dim("✓ Already set up. Nothing changed.")}\n\n`);
    return 0;
  }
  process.stdout.write(
    `\n✓ Done. Restart your agent so it picks up the MCP server.\n` +
      `${dim("  Building from Figma links: turn on Figma's MCP server; the ui-organized-figma skill combines the two.")}\n\n`,
  );
  return 0;
}

async function applyTheme(options: Options): Promise<number> {
  let prepared: PreparedTheme;
  try {
    // --modes and --default rebuild theme.css from theme.json before anything
    // else looks at it, so every check reads the stylesheet that will land.
    prepared = prepareTheme(loadBundle(options.bundle!), options);
  } catch (error) {
    if (error instanceof ModeArgError) {
      process.stderr.write(`${error.message}\n`);
      return 2;
    }
    if (error instanceof BundleError) {
      process.stderr.write(`✗ ${error.message}\n`);
      return 1;
    }
    throw error;
  }
  const { bundle, model } = prepared;

  // The bundle is loaded first so detection can be told to ignore it: an
  // unzipped bundle inside the project has a theme.css of its own, and it is
  // usually shallower than the app's.
  const project = inspectProject(options.cwd, { ignore: bundle.source });
  if (project.ambiguousThemeCss && !options.out) {
    process.stderr.write(
      `✗ This project has ${project.ambiguousThemeCss.length} theme.css files, and nothing settles which one the app loads:\n` +
        project.ambiguousThemeCss.map((path) => `    ${display(project, path)}\n`).join("") +
        `  Pass --out with the folder of the one to replace, for example:\n` +
        `    uiorg theme ${options.bundle} --out ${display(project, dirname(project.ambiguousThemeCss[0]!))}\n`,
    );
    return 2;
  }
  const target = targetFramework(project, options.framework);
  const { framework } = target;

  const fontsSource = bundle.files.get(FONTS_TS);
  const fonts: BundleFont[] = fontsSource ? parseFonts(fontsSource) : [];
  const icons = readIconSettings(bundle.files);

  const plan = planApply(bundle, project, options.out ? { out: options.out } : {});

  // A page with the uiorg:head markers gets its font links and mode written
  // too, as part of the same plan: listed, held to the same dirty-tree rule,
  // and skipped by --check.
  const page = markedPage(project, framework);
  if (page) {
    const landed = { source: dirname(plan.themeCssPath), files: bundle.files };
    plan.writes.push(planWrite(page.path, pageForTheme(project, page, landed, model)));
  }

  // Checks run before anything is written, so `--check` and a real run report
  // identically — and a failing theme is reported before it lands on disk.
  const findings: Finding[] = [
    ...target.findings,
    ...prepared.findings,
    ...checkTokenCoverage(bundle, project, framework, prepared.exact ? model : undefined),
    ...checkChartTokens(bundle, project),
    ...checkInverseTone(bundle),
    ...checkFontsPresent(bundle, fonts),
    ...(await checkFontWeights(fonts, { offline: options.offline })),
    ...checkCascade(project, plan.themeCssPath, bundle.source),
    ...checkIconAdapter(framework, icons),
  ];

  process.stdout.write(`\n${bold("UI Organized")} — applying ${bundle.preset ? `the ${bundle.preset.name} theme` : display(project, options.bundle!)}\n\n`);
  report(findings);

  const blocking = findings.filter((f) => f.severity === "error");
  if (blocking.length > 0) {
    const problems = `${blocking.length} problem${blocking.length > 1 ? "s" : ""} above`;
    // --force used to print "Not applied" here and then apply, so the one
    // line that mattered said the opposite of what happened.
    process.stdout.write(
      options.force && !options.check
        ? `\n${yellow("!")} Applying anyway (--force). The ${problems} will leave the app rendering wrong,\n` +
            `  so this still exits 1.\n\n`
        : `\n✗ Not applied — ${problems} would leave the app rendering wrong.\n` +
            `  Re-run with --force to apply anyway.\n\n`,
    );
    if (!options.force) return 1;
  }

  // A dirty tree means there is no clean `git diff` to inspect afterwards and no
  // easy way to undo — so ask, rather than overwrite someone's work in progress.
  const overwriting = plan.writes.some((w) => w.status === "updated");
  if (overwriting && project.gitClean === false && !options.force && !options.check) {
    process.stdout.write(
      `✗ Not applied — this would overwrite files and the working tree has uncommitted changes.\n` +
        `  Commit or stash first, or re-run with --force.\n\n` +
        plan.writes.filter((w) => w.status === "updated").map((w) => describeWrite(project, w)).join("\n") +
        `\n\n`,
    );
    return 1;
  }

  process.stdout.write(`${bold(options.check ? "Would write" : "Files")}\n`);
  for (const write of plan.writes) process.stdout.write(`${describeWrite(project, write)}\n`);

  if (options.check) {
    process.stdout.write(`\n${dim("Nothing written (--check).")}\n\n`);
    return blocking.length > 0 ? 1 : 0;
  }

  const changed = commit(plan);
  process.stdout.write(
    changed.length === 0
      ? `\n${dim("Everything already up to date.")}\n`
      : `\n✓ Applied ${changed.length} file${changed.length > 1 ? "s" : ""}.\n`,
  );

  const { todo, done } = nextSteps({
    project,
    framework,
    themeCssPath: plan.themeCssPath,
    defaultMode: readDefaultMode(bundle.files.get("theme.css")),
    ...(plan.iconsTsPath ? { iconsTsPath: plan.iconsTsPath } : {}),
    ...(icons ? { icons } : {}),
    fonts,
    ...(model?.version === 2 ? { modes: model.groups } : {}),
    ...(page ? { headPage: page.file } : {}),
  });
  if (done.length > 0) {
    process.stdout.write(`\n${bold("Already set up")}\n`);
    for (const line of done) process.stdout.write(`  ${green("✓")} ${line}\n`);
  }
  if (todo.length > 0) {
    process.stdout.write(`\n${bold("Next")} ${dim(`(${LABELS[framework]})`)}\n`);
    todo.forEach((step, i) => process.stdout.write(`  ${i + 1}. ${step}\n`));
  } else if (changed.length > 0) {
    process.stdout.write(`\n${dim("Nothing else to do: restart your dev server to load the new theme's fonts.")}\n`);
  } else {
    // A repeat run wrote nothing, so there is nothing new for a dev server to load.
    process.stdout.write(`\n${dim("Nothing else to do.")}\n`);
  }
  process.stdout.write("\n");
  return blocking.length > 0 ? 1 : 0;
}

/**
 * Run the CLI against `process.argv`, setting the exit code.
 *
 * This module is the *library* half of the package and never executes itself —
 * `src/cli.ts` is the bin, and it calls this unconditionally. Keeping the two
 * apart is deliberate: the previous single-module arrangement needed an
 * entry-point guard to tell "run as a bin" from "imported by a test", and that
 * guard silently disabled the whole CLI when installed. See `src/cli.ts`.
 */
export async function main(): Promise<void> {
  try {
    process.exitCode = await run(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(
      `✗ ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
    );
    process.exitCode = 1;
  }
}
