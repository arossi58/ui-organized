#!/usr/bin/env node
/**
 * The `uiorg` bin npm and pnpm link. It only loads the built CLI, which runs
 * on import (see src/cli.ts for why that is the whole design).
 *
 * It lives outside dist/ so it exists before anything is built. pnpm links a
 * workspace package's bin at install time and skips one whose file is missing
 * (`Failed to create bin … ENOENT`), so with the bin in dist/ a fresh checkout
 * had no `uiorg` for the starter templates' `dev` and `build` scripts, which
 * run `uiorg theme sync`, and nothing would re-link it after the build.
 */
import "../dist/cli.js";
