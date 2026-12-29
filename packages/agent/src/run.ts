import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { run as uiorg } from "@ui-organized/cli";
import { AGENTS_ONLY, ASSISTANTS, commit, planInstall, planUninstall, TARGETS, uninstall, type Change, type Target } from "./install.js";
import { COMMANDS, run as design } from "./scan/cli.js";
import { buildProfile, formatProfile } from "./scan/profile.js";

const USAGE = `ui-organized-agent — a UI design agent for your coding assistant

Usage
  ui-organized-agent install     Add the agent and its skills to this project
  ui-organized-agent uninstall   Remove them. Files you've edited stay
  ui-organized-agent audit …     Run the scanner yourself, or in CI. Also profile,
                                 look, guide, theme, token, contrast and learn: see audit --help

Install options
  --target <list>  claude, agents, or your assistants by name: ${Object.keys(ASSISTANTS).slice(0, 9).join(", ")},
                   ${Object.keys(ASSISTANTS).slice(9).join(", ")}.
                   Default: claude, plus agents when the project has a folder
                   for an assistant that needs it
  -g, --global     Install in your home folder, for every project
  --check          Show what would change, and write nothing
  --force          Replace files you've edited
  --no-mcp         In a UI Organized project, don't set up its MCP server
  --cwd <dir>      The project. Default: the current directory

  -h, --help       Show this
  -v, --version    Show the version
`;

function version(): string {
  return (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;
}

interface Options {
  cwd: string;
  targets: Target[];
  check: boolean;
  force: boolean;
  mcp: boolean;
  global: boolean;
}

function parse(args: string[]): Options | string {
  const options: Options = { cwd: process.cwd(), targets: [], check: false, force: false, mcp: true, global: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--check" || arg === "--dry-run") options.check = true;
    else if (arg === "--force") options.force = true;
    else if (arg === "--no-mcp") options.mcp = false;
    else if (arg === "--global" || arg === "-g") options.global = true;
    else if (arg === "--cwd" || arg === "--target") {
      const value = args[++i];
      if (!value) return `${arg} needs a value.`;
      if (arg === "--cwd") options.cwd = resolve(value);
      else {
        for (const name of value.split(",").map((s) => s.trim())) {
          const target = Object.hasOwn(TARGETS, name) ? (name as Target) : Object.hasOwn(ASSISTANTS, name) ? ASSISTANTS[name]! : undefined;
          if (!target) return `Unknown target "${name}". Use claude, agents, or one of: ${Object.keys(ASSISTANTS).join(", ")}.`;
          if (!options.targets.includes(target)) options.targets.push(target);
        }
      }
    } else return `Unknown option "${arg}".`;
  }
  if (options.global) options.cwd = homedir();
  if (!existsSync(options.cwd)) return `No folder at ${options.cwd}.`;
  if (!options.targets.length) {
    options.targets.push("claude");
    if (!options.global && AGENTS_ONLY.some((dir) => existsSync(join(options.cwd, dir)))) options.targets.push("agents");
  }
  return options;
}

const say = (text = ""): void => void process.stdout.write(`${text}\n`);
const count = (changes: Change[], status: Change["status"]): number => changes.filter((c) => c.status === status).length;

async function install(options: Options): Promise<number> {
  const { cwd, check } = options;
  const plans = options.targets.map((target) => planInstall(cwd, target, version(), options.force, undefined, options.global));

  // Someone else's skill has one of our names. Writing the rest would leave an
  // agent whose skills aren't the ones it was written for.
  const conflicts = plans.flatMap((p) => p.changes.filter((c) => c.status === "conflict"));
  if (conflicts.length) {
    process.stderr.write(`These already exist and weren't installed by this package:\n${conflicts.map((c) => `  ${c.path}`).join("\n")}\nNothing was written. Move them, or pass --force to replace them.\n`);
    return 1;
  }

  say();
  for (const plan of plans) {
    if (!check) commit(cwd, plan);
    const summary = (["created", "updated", "unchanged", "removed"] as const)
      .map((s) => [count(plan.changes, s), s] as const)
      .filter(([n]) => n)
      .map(([n, s]) => `${n} ${s}`);
    say(`${TARGETS[plan.target].root}/  for ${TARGETS[plan.target].reads}: ${summary.join(", ")}`);
    for (const c of plan.changes.filter((x) => x.status === "kept")) say(`  kept your edits to ${c.path} (--force replaces them)`);
  }

  // The home folder isn't a project: don't scan it, and set up nothing else there.
  const profile = options.global ? undefined : buildProfile(cwd);
  say(profile ? `\n${formatProfile(profile)}\n` : "");

  if (options.mcp && profile && profile.systems[0]?.id === "ui-organized" && !profile.mcp.includes("ui-organized")) {
    say("UI Organized is installed, so this also sets up its MCP server and agent rules.");
    // Its own checks explain any failure, and the agent works without it.
    const code = await uiorg(["init", "--cwd", cwd, ...(check ? ["--check"] : [])]);
    if (code !== 0) say("The MCP server wasn't set up. The agent still works. Fix the above and run: npx @ui-organized/cli init\n");
  }

  if (check) {
    say("Nothing written (--check).");
    return 0;
  }
  if (options.targets.includes("claude")) {
    say("In Claude Code, restart, then ask for any UI work, or:");
    say("  @ui-designer review the settings page");
    say("  /ui-review src/features/checkout");
    say("  claude --agent ui-designer        a whole session with it");
  }
  if (options.targets.includes("agents")) say("In other assistants, ask it to use the ui-designer skill.");
  say(options.global ? "\nIt's now in every project. A project with its own copy uses that one." : "\nCommit the files, so your team and CI get the same agent.");
  return 0;
}

function remove(options: Options): number {
  let found = false;
  for (const target of options.targets) {
    const changes = planUninstall(options.cwd, target);
    if (!changes) continue;
    found = true;
    if (!options.check) uninstall(options.cwd, target, changes);
    say(`${TARGETS[target].root}/: ${count(changes, "removed")} ${options.check ? "would be removed" : "removed"}`);
    for (const c of changes.filter((x) => x.status === "kept")) say(`  kept ${c.path}, which you edited`);
  }
  if (!found) {
    process.stderr.write("The agent isn't installed here.\n");
    return 1;
  }
  return 0;
}

export async function run(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  if (command === "-v" || command === "--version") {
    say(version());
    return 0;
  }
  if (!command || command === "-h" || command === "--help" || ((command === "install" || command === "uninstall") && rest.some((a) => a === "-h" || a === "--help"))) {
    (command ? process.stdout : process.stderr).write(USAGE);
    return command ? 0 : 2;
  }
  if (COMMANDS.includes(command)) return design(argv);
  if (command !== "install" && command !== "uninstall") {
    process.stderr.write(`Unknown command "${command}". Run ui-organized-agent --help.\n`);
    return 2;
  }
  const options = parse(rest);
  if (typeof options === "string") {
    process.stderr.write(`${options}\nRun ui-organized-agent --help for every option.\n`);
    return 2;
  }
  return command === "install" ? install(options) : remove(options);
}
