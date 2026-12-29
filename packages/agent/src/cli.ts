#!/usr/bin/env node
import { run } from "./run.js";

// Nothing but a call: npm installs bins as symlinks, which defeats an
// "am I the entry point?" guard. See packages/cli/src/cli.ts.
process.exitCode = await run(process.argv.slice(2));
