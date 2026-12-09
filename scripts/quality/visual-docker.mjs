/**
 * Run the visual gate inside the pinned Playwright container.
 *
 * Screenshot baselines are per-platform: Playwright suffixes each one with the
 * platform that rendered it (`snapshotPathTemplate` in
 * apps/storybook/playwright.config.ts). Font rasterisation differs between macOS,
 * a bare ubuntu-latest runner and the Playwright image, so a baseline only means
 * something if everyone renders it the same way - which means everyone renders
 * it in this container.
 *
 * CI compares against the `-linux` set this script records. A story with no
 * baseline is reported as "not yet recorded" rather than as a diff, which the
 * aggregator distinguishes deliberately - "we have never measured this" and
 * "this changed" are different facts - so a new story needs its baseline
 * recorded here and committed, or the docs show its Visual cell as "none".
 *
 * It installs and builds inside the container, so it replaces the checkout's
 * node_modules with Linux ones: run it from a worktree, not your working
 * checkout, or reinstall afterwards.
 *
 * Regenerate baselines after an intended visual change:
 *   pnpm --filter @ui-organized/storybook run test:visual:docker -- --update-snapshots=all
 *
 * `=all`, not the bare flag: that rewrites only baselines past the gate's
 * threshold (`maxDiffPixelRatio` 0.01, and Playwright's per-pixel colour
 * threshold), so a change smaller than that stays in the old image. On macOS
 * #121's smaller spinners did, and the Nov 30 surface retune did in 567 of 580.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// Pinned to the @playwright/test version in apps/storybook, because the browser
// build is what determines the pixels. Bumping one without the other silently
// invalidates every baseline.
const pkg = JSON.parse(readFileSync(resolve(root, "apps/storybook/package.json"), "utf8"));
const version = (pkg.devDependencies["@playwright/test"] ?? "").replace(/^[^0-9]*/, "");
const image = `mcr.microsoft.com/playwright:v${version}-noble`;

if (spawnSync("docker", ["info"], { stdio: "ignore" }).status !== 0) {
  console.error(
    `x Docker is not available.\n\n` +
      `  Visual baselines are rendered in ${image} so that a\n` +
      `  developer's screenshots are byte-identical to CI's. Without Docker you can still\n` +
      `  run every other gate, and CI will run this one on your PR.\n\n` +
      `  To regenerate baselines locally, install Docker Desktop and re-run.`,
  );
  process.exit(1);
}

// `pnpm run test:visual:docker -- --update-snapshots=all`, the form documented above
// and in ci.yml, hands this script a literal `--` first. Passed on, it ends
// Playwright's options, so `--update-snapshots` arrived as a positional argument,
// not the option: all 581 stories ran, compared and failed against the stale
// baselines, and nothing was written.
const args = process.argv.slice(2);
const passthrough = (args[0] === "--" ? args.slice(1) : args).join(" ");
const result = spawnSync(
  "docker",
  [
    "run",
    "--rm",
    "--ipc=host",
    // CI's runners are x86_64. On an Apple Silicon Mac Docker would pick the
    // image's arm64 build, whose Chromium rasterises differently, so baselines
    // recorded there would not be CI's. Rosetta or QEMU runs the x86_64 build.
    "--platform",
    "linux/amd64",
    // A checkout that has been installed on the host already has node_modules
    // with the host's native bindings (oxc-parser, esbuild, rollup). pnpm sees
    // the platform differs and asks before reinstalling; with no terminal to
    // answer it went on without reinstalling, and Storybook's build then failed
    // on a missing linux-x64 binding. Under CI it reinstalls without asking.
    // That replaces the host's node_modules with Linux ones, so run this from
    // a checkout you can reinstall afterwards.
    "-e",
    "CI=true",
    "-v",
    `${root}:/work`,
    "-w",
    "/work",
    image,
    "bash",
    "-lc",
    [
      "corepack enable",
      "pnpm install --frozen-lockfile",
      // What Storybook loads, built as CI's setup action builds it: the
      // libraries' dist and the inspector addon's, which a checkout without
      // a build doesn't have.
      "pnpm turbo run build --filter=@ui-organized/storybook^...",
      "pnpm --filter @ui-organized/storybook exec storybook build --quiet",
      `pnpm --filter @ui-organized/storybook exec playwright test --project=visual ${passthrough}`,
    ].join(" && "),
  ],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
