import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { BundleError, loadBundle, type Bundle } from "./bundle.js";
import { bold, dim, green } from "./output.js";
import { pickPreset, presetLines } from "./presets.js";
import { readManifest, renderTemplate, TemplateError } from "./template.js";

/**
 * `uiorg create`: a new project from one of the starters.
 *
 * The starters are `templates/<framework>` in the repo. The build copies them
 * into `dist/templates/`, with `versions.json` mapping each `@ui-organized/`
 * package to the range a project should depend on, since the repo copies say
 * `workspace:*`. Run from source (the tests), there is no `dist/templates/`,
 * and the repo's own `templates/` is used instead.
 */

export const STARTERS = ["react", "svelte", "vue", "angular"] as const;
export type Starter = (typeof STARTERS)[number];

const NAMES: Record<Starter, string> = {
  react: "React",
  svelte: "Svelte",
  vue: "Vue",
  angular: "Angular",
};

export class CreateUsageError extends Error {}

export interface CreateOptions {
  dir?: string;
  framework?: Starter;
  with?: string[];
  theme?: string;
  agents: boolean;
  install: boolean;
  offline: boolean;
  yes: boolean;
}

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

/** The package manager that ran us, from the user agent every one of them sets. */
export function packageManager(agent = process.env.npm_config_user_agent ?? ""): PackageManager {
  const name = /^(\w+)\//.exec(agent)?.[1];
  return name === "pnpm" || name === "yarn" || name === "bun" ? name : "npm";
}

/** How to run a package.json script with `pm`. */
function runScript(pm: PackageManager, script: string): string {
  if (pm === "npm") return script === "start" ? "npm start" : `npm run ${script}`;
  if (pm === "bun") return `bun run ${script}`;
  return `${pm} ${script}`;
}

/** A folder name as an npm package name: lower case, and only what npm allows. */
export function packageName(dir: string): string {
  return (
    basename(resolve(dir))
      .toLowerCase()
      .replace(/[^a-z0-9._~-]+/g, "-")
      .replace(/^[._-]+|-+$/g, "") || "my-app"
  );
}

/**
 * The starters: `UIORG_TEMPLATES` if set (tests, and trying a starter edit
 * without rebuilding), else the ones built into dist/, else the repo's own.
 */
function templatesRoot(): string {
  if (process.env.UIORG_TEMPLATES) return resolve(process.env.UIORG_TEMPLATES);
  const built = fileURLToPath(new URL("./templates/", import.meta.url));
  if (existsSync(built)) return built;
  return fileURLToPath(new URL("../../../templates/", import.meta.url));
}

function readVersions(root: string): Record<string, string> | undefined {
  const path = resolve(root, "versions.json");
  return existsSync(path)
    ? (JSON.parse(readFileSync(path, "utf8")) as Record<string, string>)
    : undefined;
}

export function parseCreateArgs(args: string[]): CreateOptions {
  const options: CreateOptions = { agents: false, install: true, offline: false, yes: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const value = (name: string) => {
      const next = args[++i];
      if (!next) throw new CreateUsageError(`${name} needs a value.`);
      return next;
    };
    if (arg === "--framework" || arg === "-f") {
      const framework = value(arg);
      if (!STARTERS.includes(framework as Starter)) {
        throw new CreateUsageError(
          `There's no ${framework} starter. Pick one of: ${STARTERS.join(", ")}.`,
        );
      }
      options.framework = framework as Starter;
    } else if (arg === "--with") {
      options.with = value(arg)
        .split(",")
        .map((extra) => extra.trim())
        .filter(Boolean);
    } else if (arg === "--theme") options.theme = value(arg);
    else if (arg === "--agents") options.agents = true;
    else if (arg === "--no-install") options.install = false;
    else if (arg === "--offline") options.offline = true;
    else if (arg === "--yes" || arg === "-y") options.yes = true;
    else if (arg.startsWith("-")) throw new CreateUsageError(`Unknown option "${arg}" for create.`);
    else if (options.dir === undefined) options.dir = arg;
    else throw new CreateUsageError(`One folder at a time: "${options.dir}" or "${arg}"?`);
  }
  return options;
}

/** Asks for what wasn't passed, on a terminal. Anywhere else, a missing framework is an error. */
async function complete(options: CreateOptions, root: string): Promise<void> {
  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY) && !options.yes;
  if (!interactive) {
    if (!options.framework) {
      throw new CreateUsageError(
        `Which library? Pass --framework ${STARTERS.join("|")}, or run this in a terminal to be asked.`,
      );
    }
    options.dir ??= "my-app";
    options.with ??= [];
    return;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (!options.dir) {
      const answer = (await rl.question(`Project folder ${dim("(my-app)")} `)).trim();
      options.dir = answer || "my-app";
    }
    while (!options.framework) {
      const list = STARTERS.map((fw, i) => `${i + 1}) ${NAMES[fw]}`).join("  ");
      const answer = (await rl.question(`Which library?  ${list}  `)).trim().toLowerCase();
      const picked = STARTERS[Number(answer) - 1] ?? STARTERS.find((fw) => fw === answer);
      if (picked) options.framework = picked;
    }
    if (!options.theme) {
      const list = presetLines(({ name }, i) => `${i + 1}) ${name}`);
      process.stdout.write(`Which theme?\n${list.map((line) => `  ${line}\n`).join("")}`);
      while (!options.theme) {
        const picked = pickPreset(await rl.question(`Number or name ${dim("(1)")} `));
        if (picked) options.theme = picked.id;
      }
    }
    if (!options.with) {
      options.with = [];
      const manifest = readManifest(resolve(root, options.framework));
      for (const [name, { description }] of Object.entries(manifest.extras)) {
        const answer = (await rl.question(`Add ${description}? ${dim("(y/N)")} `)).trim();
        if (/^y(es)?$/i.test(answer)) options.with.push(name);
      }
    }
  } finally {
    rl.close();
  }
}

/**
 * Writes the project, then hands off to `run` for the parts other commands
 * already own: `uiorg theme` for `--theme`, `uiorg init` for `--agents`.
 */
export async function runCreate(
  args: string[],
  run: (argv: string[]) => Promise<number>,
): Promise<number> {
  const options = parseCreateArgs(args);
  const root = templatesRoot();
  await complete(options, root);
  const framework = options.framework!;
  const dest = resolve(options.dir!);
  const shown = relative(process.cwd(), dest) || ".";
  const versions = readVersions(root);

  // A theme that won't load fails now, before there's a half-made app to clean up.
  let theme: Bundle | undefined;
  if (options.theme) {
    try {
      theme = loadBundle(options.theme);
    } catch (error) {
      if (!(error instanceof BundleError)) throw error;
      process.stderr.write(`✗ ${error.message}\n  Nothing was written.\n`);
      return 1;
    }
  }

  let files: string[];
  try {
    files = renderTemplate(resolve(root, framework), dest, {
      with: options.with ?? [],
      name: packageName(dest),
      ...(versions ? { versions } : {}),
    });
  } catch (error) {
    if (error instanceof TemplateError) {
      process.stderr.write(`✗ ${error.message}\n`);
      return 1;
    }
    throw error;
  }

  const kept = options.with?.length ? `, with ${options.with.join(" and ")}` : "";
  process.stdout.write(
    `\n${green("✓")} ${bold(`${framework === "angular" ? "An" : "A"} ${NAMES[framework]} app in ${shown}`)}${kept}: ${files.length} files\n`,
  );
  if (!versions) {
    process.stdout.write(
      dim(`  From the repo's templates/: its @ui-organized packages stay workspace:*.\n`),
    );
  }

  let status = 0;
  const pm = packageManager();
  let installed = false;
  if (options.install) {
    process.stdout.write(`\nInstalling with ${pm}…\n`);
    const result = spawnSync(pm, ["install"], {
      cwd: dest,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    installed = result.status === 0;
    if (!installed) {
      process.stderr.write(`\n✗ ${pm} install didn't finish. Run it in ${shown} to see why.\n`);
      status = 1;
    }
  }

  // After the install, so the token coverage check can read the library's
  // contract. Before it, every new app with --theme said coverage wasn't checked.
  // The default is the theme a starter already has.
  if (options.theme && theme?.preset?.id !== "default") {
    // A new folder has nothing of the user's to overwrite, so --force only
    // waives the clean-tree rule, which a folder inside a repo would trip.
    process.stdout.write(
      `\nApplying ${theme?.preset ? `the ${theme.preset.name} theme` : options.theme}…\n`,
    );
    const themeArgs = ["theme", options.theme, "--cwd", dest, "--force"];
    if (options.offline) themeArgs.push("--offline");
    status = (await run(themeArgs)) || status;
  }
  if (options.agents) {
    process.stdout.write(`\nSetting up AI agents…\n`);
    status = (await run(["init", "--cwd", dest, "--framework", framework])) || status;
  }

  const steps = [
    ...(shown === "." ? [] : [`cd ${shown}`]),
    ...(installed ? [] : [`${pm} install`]),
    runScript(pm, framework === "angular" ? "start" : "dev"),
  ];
  process.stdout.write(
    `\n${bold("Next")}\n${steps.map((step) => `  ${step}`).join("\n")}\n\n` +
      `To change the theme, replace src/theme/ with a Theme Builder export, or run\n` +
      `  npx uiorg theme ~/Downloads/my-theme.zip\n` +
      `or name a pre-made one, such as npx uiorg theme soft. uiorg theme list has them all.\n\n`,
  );
  return status;
}
