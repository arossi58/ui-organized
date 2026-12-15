#!/usr/bin/env node
/**
 * `npm create @ui-organized@latest`: npm installs this package and runs its
 * bin, which is `uiorg create` and nothing else. All of it lives in the CLI,
 * so the two can't drift; this package exists for the name `npm create`
 * looks for (`@ui-organized/create`).
 *
 * The CLI is a dependency, not bundled: `uiorg theme` must be installable on
 * its own, and the starters ship inside it.
 */
import { run } from "@ui-organized/cli";

process.exitCode = await run(["create", ...process.argv.slice(2)]);
