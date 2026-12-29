# ui-organized

Design system published for four frameworks off one framework-neutral core.
pnpm@9 workspaces + turbo. Node ESM throughout.

## graphify

Knowledge graph at `graphify-out/`: **17,302 nodes, 35,653 edges, 646 curated communities.**

**The `graphify` binary is at `~/.local/bin/graphify`, which is NOT on this shell's PATH.**
Run `export PATH="$HOME/.local/bin:$PATH"` once per session before the commands below.
Fallback: `$(cat graphify-out/.graphify_python) -m graphify <cmd>`.

Query the graph **before** grepping, globbing, or bulk-reading files for any codebase question:

| Need | Command |
|---|---|
| How does X work / what links A to B | `graphify query "<symbols>" --budget 2000` |
| Blast radius — what breaks if I change X | `graphify affected "<node-id>" --depth 2` |
| Shortest connection between two things | `graphify path "A" "B" --undirected` |
| What is this symbol, and its neighbours | `graphify explain "<node-id>"` |
| Architectural hubs | `graphify god-nodes --top 20` |

Measured at **62x fewer tokens** than reading the corpus. `GRAPH_REPORT.md` is 130 KB — open it
only for a deliberate architecture pass, and `sed -n` a section rather than `cat`.
`graph.json` is 15 MB; never read it directly.

This graph is undirected, but `path` searches directed by default — always pass
`--undirected` or it reports "no path" for pairs that are two hops apart.

**Phrase queries as symbols, not prose.** Start nodes are picked by naive keyword match, so
"how do the four framework libraries share styles" latches onto test constants named `FOUR` and
`LIBRARIES` and returns 146 noisy nodes. `"alertStyles avatarStyles Alert.styles.ts"` returns 38
relevant ones. `explain` and `affected` need a *unique* match — when they report ambiguity, pass
the full node id (e.g. `packages_svelte_src_lib_types_arkforwardable`) from `query` output.

Trust boundaries: ~20% of edges have a dangling endpoint, 206 files (mostly `.svelte`/`.vue`
SFCs) parse only partially, and ~4,000 nodes are isolated. **Presence of an edge is strong
evidence; absence is weak** — confirm any "nothing uses this" conclusion with grep.

### Keeping the graph current

- After editing **code**: `graphify update .` — AST-only, no LLM, no API key, ~1 min.
- After editing **docs**: re-run `/graphify`; `update` never re-extracts semantic files.

⚠️ **`update` and `cluster-only` re-cluster and overwrite the curated community names** with hub
filenames (`public-api.ts`, `SIZES`). They back the old graph up to `graphify-out/<date>/` first.
To restore: map each new community to the old `community_name` its nodes carried in
`graphify-out/<date>/graph.json` (majority vote), write that to `graphify-out/.graphify_labels.json`,
then run `graphify label . --missing-only`, which preserves an existing labels file and
regenerates `graph.json`, `GRAPH_REPORT.md` and `graph.html` from it.

## Repo map

- `packages/` — `core` (framework-neutral CSS + style recipes; source of truth), the four
  libraries `react` `svelte` `vue` `angular`, plus `tokens` `schema` `resolver` `export`
  `token-io` `utils` `cli` `react-vite`, the data table pair `table-core` + `react-table`, and the
  charts: `charts-core` + `react-charts` `svelte-charts` `vue-charts` `angular-charts` (Unovis; see CHARTS.md),
  and the marketing blocks: `blocks-core` + `react-blocks` `svelte-blocks` `vue-blocks` `angular-blocks`
  (the ports have Section, Container and Grid so far; see BLOCKS.md).
- `packages/agent` — the optional design agent (`npx @ui-organized/agent install`). `agent/` and `skills/` are
  its text, `src/scan/` the dependency-free scanner it runs, `src/look/` its browser check, `src/guide/` the reader for Apple's and Material's
  guideline pages (`pnpm --filter @ui-organized/agent guide:live` checks that every topic still opens; the network keeps it out of CI), `src/theme/` the Theme Builder's
  store and exporters bundled from `apps/marketing`, `scripts/build-payload.ts` what ships. `test/content.test.ts`
  holds the text to its size budget and checks every link, skill and rule it names; a new rule needs a case in `test/rules.test.ts`.
- `apps/` — `storybook` (component workbench; hosts every quality gate), `marketing`
  (Vite + React Router docs site, **not** Next.js), `builder`, `token-manager`, `figma-plugin`.
- `tooling/` — `code-connect` (Figma↔code manifest + MCP server), `parity` (cross-framework
  DOM parity harness), `storybook-inspector`, `figma-*` plugins, `eslint-config`, `tsconfig`.
- `examples/` — real consumers used as **release gates**: built for real and their rendered
  output asserted, the only thing that catches tree-shaking regressions.
- `templates/` — the four starters `uiorg create` copies out (from the CLI's `dist/templates/`,
  filled in at build time; `npm create @ui-organized` is `packages/create`), one per library. Changing the theme
  touches only their `src/theme/`; see `templates/README.md` for the `uiorg:with` extras markers
  and the gates that hold them (`scripts/smoke-starters.mjs`, in `pnpm smoke`).
- `manifest/` — generated: `components.json`, `latest-hashes.json`, `test-status.json`.

Every workspace package is `@ui-organized/<dir>`, except `apps/figma-plugin` =
`@ui-organized/figma-token-plugin` and `packs/ui-organized` = `@ui-organized/pack-ui-organized`.

## Commands

```
pnpm build | test | typecheck        # turbo, all workspaces
pnpm lint                            # eslint over the whole repo, direct (turbo lint runs per-package)
pnpm quality                         # all nine gates + aggregate report
pnpm quality:lint|unit               # lint + token checks; every workspace vitest suite
pnpm quality:visual|a11y|interaction|browsers    # one gate, React via Storybook
pnpm quality:a11y:frameworks|interaction:frameworks|visual:frameworks   # the other three libraries
pnpm quality --skip-build            # reuse existing Storybook build; much faster
pnpm --filter @ui-organized/parity test:browser   # parity's browser half: CI only (4 shards), 35–40 min whole
pnpm check:tarballs                  # pack every publishable package, assert its exports resolve inside
pnpm check:published                 # every publishable package@version is on npm (release.yml runs it after a publish)
pnpm check:ark-current               # the lockfile's Ark UI is the newest npm has in each declared range (release.yml runs it before versioning or publishing)
pnpm local-registry                  # build + check:tarballs, publish all to a Verdaccio on 127.0.0.1 (never npm: ~/.npmrc is never read), serve until Ctrl+C for a test app to install from
pnpm smoke:registry                  # local-registry --exec: npm create @ui-organized for every starter ± extras, then install, build, render (release.yml runs it before publishing)
pnpm generate:theme-presets          # rewrite the pre-made themes in packages/cli/themes/ and the Figma plugin from the Theme Builder's (state/presets.ts); a marketing test fails while they differ
pnpm smoke                           # release smoke, 30 suites: cli + mcp + agent (packed tarballs), each library's icons, Svelte's and Vue's per-component CSS, the four tables + Get Started's Angular CLI app, the four libraries' charts twice (core and every chart), the four libraries' blocks, and the four starters (production builds)
```

Lint, unit, a11y and interaction block — including the `:frameworks` pair, which
run Svelte/Vue/Angular on the parity harness because Storybook depends on
`@ui-organized/react` alone. Visual (both) and cross-browser are advisory: they
report but never fail.

**A gate added to `scripts/quality/run.mjs` is not a gate until it is also added
to the `gate` matrix in `.github/workflows/ci.yml`.** CI runs each `quality:*`
script as its own parallel job and never bare `pnpm quality`, so the three
framework gates above shipped running on nobody's machine but their author's.

The same goes for vitest: **CI never runs `pnpm test`.** `quality:unit` is the
only place a suite runs, and it fails if a workspace package with a `test` script
is missing from `PACKAGES` in `scripts/quality/unit.mjs`. A suite with no
component to attach to (parity SSR, code-connect, the CLI, the token pipeline)
goes in with `attribute: false`.

### Selective CI

**On a PR the gates run only for the components the diff can reach. A push to
main runs nothing when the merged PR already tested that exact tree, and
otherwise runs the diff since main was last green. Everything runs nightly.**
`scripts/quality/affected.mjs` classifies the diff, `scripts/quality/last-green.mjs`
decides a main push's base, and CI's `classify` job exports the result. Local
runs are unfiltered, so `pnpm quality` is unchanged. Drafts run nothing until
marked ready.

- Ask why a main push was skipped or narrowed, from a laptop:
  `GITHUB_REPOSITORY=arossi58/ui-organized node scripts/quality/last-green.mjs --sha <merge>`.
  A merge verifies only if main was green just before it and the PR's latest run
  passed after main last moved. A merge made while that run was still going
  (#36) falls back to narrowing.
- **The deployed docs' test status comes from main's last full run**, cached by
  commit (`test-status-full-<sha>`), not from narrowed runs, which would blank
  every component they skipped. Staging's lags main by at most a day;
  production's is whatever staging had when the last release promoted it.
- `roadmap-sync.yml` dispatches CI with `full=false`; a manual dispatch is full.

- `QUALITY_COMPONENTS` — comma-separated slugs. Read in **one place per harness**:
  `apps/storybook/shared/story.ts` (which narrows visual, interaction, a11y and
  cross-browser at once, plus `storyTest` for the hand-written specs) and
  `tooling/parity/browser/scenarios/index.ts`. A new browser gate that enumerates
  through those inherits the filter; one that enumerates its own way does not.
- `QUALITY_PACKAGES` — pnpm's `...[base]` answer, consumed by `quality:unit`,
  plus code-connect whenever `packages/` or `manifest/` changed (its tests read
  both by path, so pnpm's graph has no edge to it).
- Ask why a run was narrowed: `node scripts/quality/affected.mjs --paths <files>`.

Two properties hold this together, and a change that breaks either makes the
narrowing unsafe rather than merely slow:

- **An unrecognised path forces a full run.** Adding a directory that no pattern
  in `affected.mjs` matches costs a full suite, never a silent empty one.
- **An untested component reports `none`, not `pass`.** Filtered-out stories are
  never collected, and `rollUp` returns `{ status: "none" }` for zero rows. Never
  filter by registering *skipped* tests — a set of rows that are all skips rolls
  up to `pass`, which is the one outcome that would make this dangerous.

`${QUALITY_COMPONENTS:+--pass-with-no-tests}` on each Playwright script is why a
filter matching no stories is not a failure; unset, "no tests found" still fails,
because on a full run that means a broken glob.

## Copy editor

`pnpm copy-editor` runs the marketing site with an in-page editor: click text, edit it, and the
source string is rewritten in place (`apps/marketing/copy-editor/`). It never commits, and it is
absent from builds and from plain `pnpm dev`. "All copy" reaches text you can't click, such as
meta titles, and lists this session's edits with undo.

It matches clicked text against strings parsed from the source, so it can't edit computed text
(plurals, `${}`), and text beside an inline `<Link>` edits as separate segments. Generated files
are deliberately out of its allowlist in `store.ts`.

## Gotchas that waste tokens if forgotten

- **A green run on main deploys staging, not production.** uiorganized.com
  changes only when `release.yml` publishes to npm, which promotes the `site`
  artifact CI built for that commit (`deploy-production.yml`). A fix that is
  "merged but not live" is usually waiting for a release, not broken. The
  manual Promote to production workflow skips the release, and takes every
  unreleased change on main with it. Staging sits behind HTTP Basic Auth
  (`workers/staging-gate.js`, password = the `STAGING_PASSWORD` repo secret),
  so a request without credentials gets a 401, not the site.
- **CI runs steps as root inside the Playwright container, but `$HOME`
  (`/github/home`) belongs to `pwuser`.** That uid mismatch has broken two
  unrelated things, and the errors named neither: git refused the checkout
  ("dubious ownership"), which made `quality:lint` report the token contract as
  stale because `git diff --exit-code` exits 128 on failure and 1 on a diff; and
  Firefox and WebKit refuse to launch at all. Fixed by `safe.directory` in
  `.github/actions/setup` and `HOME: /root` on the browser steps. If something
  else in CI fails in a way that makes no sense locally, check this third.
- **A CI failure in the `report` job is almost never about the aggregator.**
  It runs after every gate even when one failed, so read the first red *job*,
  not the last. A gate showing "not-run" on the docs means that gate's job
  uploaded no `quality-<name>` report, usually because it died in setup.
  (`.github/actions/setup` builds `./packages/*` plus each app's dependency
  closure; a gate that reaches further than that is the usual cause.)
- **Apps consume `dist`, not `src`.** `packages/react`'s `exports` map points only at `dist/`
  with no source condition, so Storybook and marketing load the *built* package. Rebuild the
  package (and restart Storybook) before believing any browser check or screenshot.
- **`@ui-organized/cli`'s `test:smoke` shells out to `pnpm build`.** Never run it concurrently
  with a turbo build — the nested invocation races the outer graph and poisons the turbo cache.
- **`pnpm generate:palette` currently fails.** It reads `tokens-update/core-color.css`, but
  `tokens-update/` is gitignored (`.gitignore:6`) and absent from this working copy. The palette
  outputs (`packages/tokens/src/primitive/core-color.json`, `packages/utils/src/coreColors.ts`)
  are generated — never hand-edit them; restore the source dir first. The palette tool's
  `defaultPalette.js` is no longer generated: it reads `getCoreFamily` from utils at runtime.
- **graphify's detector false-flags token files as secrets** (`token-contract.json`,
  `*-tokens.css`, `tokens-export.yml`). They are design tokens, not credentials — they are simply
  absent from the graph, so read them directly.
- MCP server `code-connect` is registered in `.mcp.json`. It maps Figma components to real React
  components and refuses to guess — honour its `found:false` contract rather than inventing one.
