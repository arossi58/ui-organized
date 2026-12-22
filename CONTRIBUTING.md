# Contributing

Thanks for contributing to UI Organized! This repo is a pnpm + Turborepo monorepo.

## Local development

```bash
pnpm install
pnpm dev        # run the apps
pnpm test       # unit tests (turbo test)
pnpm quality    # the nine gates in scripts/quality/run.mjs (CI runs them as parallel jobs)
pnpm lint
pnpm typecheck
```

Node `>=20` and pnpm `>=9` (the version is pinned via `packageManager` in
`package.json`).

## Continuous integration

Every push to `main` and every pull request runs **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).
It runs the nine gates in [`scripts/quality/run.mjs`](scripts/quality/run.mjs) as parallel
jobs: lint and unit tests in one, then a job each for four browser gates on React through
Storybook and three on Svelte, Vue and Angular through the parity harness. It adds two that
`pnpm quality` leaves out, the browser half of the cross-framework parity gate and the release
smoke, and last it builds the site. CI must be green for a PR to merge — it also gates every
deploy.

| Gate                                   | What it checks                                                                                                                                                                                                                                                                                                                                                 | Command                                           | Blocks merge? |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------- |
| **Tokens & lint**                      | ESLint, Stylelint, typecheck, the derived token contract, the component manifest, undeclared workspace imports, one version per fixed release group; Prettier reports                                                                                                                                                                                          | `pnpm quality:lint`                               | **Yes**       |
| **Unit**                               | Every workspace package's vitest suite, including the SSR half of the parity gate. A package with a `test` script the gate doesn't list fails it                                                                                                                                                                                                               | `pnpm quality:unit`                               | **Yes**       |
| **Accessibility**                      | axe-core over every story (all of them on Chromium, each component's canonical story elsewhere)                                                                                                                                                                                                                                                                | `pnpm quality:a11y`                               | **Yes**       |
| **Accessibility · svelte/vue/angular** | axe-core on the other three libraries, compared against React's result for the same scenario                                                                                                                                                                                                                                                                   | `pnpm quality:a11y:frameworks`                    | **Yes**       |
| **Interaction**                        | The keyboard contract on every component, plus behaviour specs, on Chromium/Firefox/WebKit                                                                                                                                                                                                                                                                     | `pnpm quality:interaction`                        | **Yes**       |
| **Interaction · svelte/vue/angular**   | The keyboard contract in the other three libraries: hidden parts stay unrendered, interactive parts are reachable, focus is visible                                                                                                                                                                                                                            | `pnpm quality:interaction:frameworks`             | **Yes**       |
| **Visual regression**                  | A screenshot of every story, diffed against a committed baseline                                                                                                                                                                                                                                                                                               | `pnpm quality:visual`                             | No — reports  |
| **Visual · svelte/vue/angular**        | Each of the other three libraries screenshotted beside React in the same run                                                                                                                                                                                                                                                                                   | `pnpm quality:visual:frameworks`                  | No — reports  |
| **Cross-browser**                      | Every story renders on Firefox and WebKit with no console errors                                                                                                                                                                                                                                                                                               | `pnpm quality:browsers`                           | No — reports  |
| **Parity (browser)** · CI only         | The DOM all four libraries render, compared in a browser: portalled overlays, open states, toasts, and all of Angular. Sharded four ways                                                                                                                                                                                                                       | `pnpm --filter @ui-organized/parity test:browser` | **Yes**       |
| **Smoke** · CI only                    | Every publishable tarball carries what its `exports` map promises. Then the packed CLI and MCP server run as installed, each library's icons register and render, a one-Button Svelte or Vue app ships only the CSS it uses, and the four data tables, Get Started's Angular CLI app, the four libraries' charts and React's blocks survive a production build | `pnpm check:tarballs && pnpm smoke`               | **Yes**       |

`pnpm quality` runs the first nine and writes `manifest/test-status.json`, which the docs site
reads: every component page has a **Quality** section, and
[Foundations → Quality](https://uiorganized.com/docs/foundations/quality) lists the whole
library. CI regenerates that file _before_ building the marketing app, so a
deployed page always shows the results of the run that built it.

On a pull request the gates run only for the components your diff can reach
([`scripts/quality/affected.mjs`](scripts/quality/affected.mjs) decides, and a path it doesn't
recognise runs everything), and a draft runs nothing until it's marked ready. Everything runs
nightly, and `pnpm quality` locally always runs everything.

The visual gates and cross-browser are advisory on purpose. A pixel diff is usually an
intended redesign, and a gate that cries wolf on every restyle is one people learn to
force-merge past. They still report, and the result still shows on the docs page.

### Closed overlays

The four libraries render the same markup, with one exception: an overlay while it's
closed. **What a closed menu, popover, select, combobox, dialog or sheet leaves in the
document is not part of the contract between the libraries.** Some surfaces are mounted
from the start and hidden while closed, others only when they open, and the same component
can do one in React and the other in Angular. The headless layer decides some of that (Ark
UI in three libraries, the Angular CDK in the fourth), and a component or block decides the
rest when it renders its content only while open. DataTable's sort menu stays mounted in
React and is mounted on open in Angular; its page-size Select's popup is the other way
round. Angular's AppShell keeps an empty, closed Sheet in its rail layout, where React
renders none.

What every library does promise:

- **Closed is hidden from everyone.** Anything a closed overlay leaves in the document is
  `hidden`: it takes no space, isn't painted, can't take focus and isn't in the
  accessibility tree. A closed popup still on screen is a bug in any library. A component
  rule that sets `display` beats the browser's own `[hidden]` rule, which is why the popup
  rules in core that set one repeat `display: none` for `[hidden]` (`Combobox.css`,
  `ColorPicker.css`).
- **Open is identical.** Once it opens, the surface and everything in it match React's:
  the same parts, classes, content and ARIA.

When you port or change an overlay:

- Mount it the way that library's headless layer does by default. Don't add or remove
  elements only so its closed state matches another library's.
- Open it before a test looks inside it, here or in an app. In some library its content
  won't exist until then.
- In parity, a case or scenario that opens nothing leaves the closed surfaces out of the
  comparison (`CLOSED_SURFACES` in `tooling/parity/browser/scenarios/DataTable.ts`, and the
  `exclude` lists of the SSR cases in `tooling/parity/src/cases/`). A scenario that opens an
  overlay compares it in full.

### Visual baselines

Baselines live in `apps/storybook/visual/__screenshots__/` and are **per-platform**. CI
renders inside the pinned Playwright container, so its baselines are `-linux`; a local macOS
run produces `-darwin`. To regenerate after an intended design change:

```bash
# locally (macOS baselines)
pnpm --filter @ui-organized/storybook run test:visual:update

# the same container CI uses (Linux baselines) — needs Docker
pnpm --filter @ui-organized/storybook run test:visual:docker -- --update-snapshots=all
```

Both rewrite every baseline (`=all`). The bare `--update-snapshots` rewrites only those past
the gate's thresholds, so a change smaller than that, a spinner two pixels smaller or a
background a few levels lighter, stays in the old image and the baseline is quietly stale.

Without Docker, run **Actions → CI → Run workflow** with _update-visual-baselines_ checked
and commit the `visual-baselines` artifact it uploads.

### Accessibility debt

`apps/storybook/a11y/known-violations.json` records the accessibility violations that exist
today, so the gate can block **new** ones while the backlog is worked down. Entries there are
open bugs, not accepted exceptions — the file should only ever shrink. Regenerate it with
`node scripts/quality/a11y-baseline.mjs` **to record a fix**, never to turn a red build
green. Genuinely accepted exceptions live in `ACCEPTED` in
[`apps/storybook/a11y/axe.spec.ts`](apps/storybook/a11y/axe.spec.ts), each with its reason.

### Preview deployments

After CI passes on a PR, a **maintainer-side** workflow
([`ci-report.yml`](.github/workflows/ci-report.yml)) deploys a Cloudflare preview and
posts (or updates) a sticky comment on your PR with the preview URL — links to the
marketing site, the builder, and Storybook. The preview appears **shortly after** CI
finishes, not during CI, because it runs in a separate trusted workflow.

### Fork PRs — what to expect

For security, pull requests **from forks** run CI with read-only permissions and **no
repository secrets or variables**. That's expected and safe; it only means your preview
builds in a slightly reduced mode:

- **Analytics** is off (no `VITE_CF_ANALYTICS_TOKEN`).
- The **contact form** is stubbed and **Turnstile** is hidden (no
  `VITE_CONTACT_ENDPOINT` / `VITE_TURNSTILE_SITE_KEY`).

Everything else — the full UI, the builder, Storybook — works normally in the preview.
Branch PRs from maintainers (same-repo) build with those values present.

The repo never runs untrusted PR code in a privileged, credentialed context (it avoids
the dangerous fork-PR trigger that would do so).

## Deployments

| Environment    | URL                                   | Updated by                          |
| -------------- | ------------------------------------- | ----------------------------------- |
| **Production** | `uiorganized.com`                     | A Release run that publishes to npm |
| **Staging**    | `staging.uiorganized.com`             | Every green CI run on `main`        |
| **Preview**    | a `*.workers.dev` URL in a PR comment | Every PR, after CI passes           |

Production changes only when packages are published, so the docs never describe a
component or prop that npm doesn't have yet. Whatever has merged since the last release
is on staging. Production is never rebuilt: a release promotes the `site` artifact CI
built for that commit, the same one staging was given
([`deploy-production.yml`](.github/workflows/deploy-production.yml)).
[`deploy-staging.yml`](.github/workflows/deploy-staging.yml) puts any branch on staging
by hand, until the next green run on `main` replaces it.

Staging is password-protected, because it shows work that hasn't been released. The
browser asks for a username and password: any username works, and the password is the
`STAGING_PASSWORD` repository secret, so ask a maintainer for it. The gate is
[`workers/staging-gate.js`](workers/staging-gate.js). Every staging deploy uploads the
secret to it, and refuses to deploy when the secret isn't set. To change the password,
update the secret, then run **Deploy staging** (or wait for the next green run on `main`).

## Releases

Package releases go through [Changesets](https://github.com/changesets/changesets). If
your change affects a published package, add a changeset:

```bash
pnpm changeset
```

To release, from the Actions tab:

1. Run **Release**. With changesets pending, it opens or updates the "Version Packages"
   PR, which bumps versions, writes changelogs and dates each new version.
2. Merge that PR and wait for its CI run to update staging. Check the release there.
3. Run **Release** again. It stops before publishing unless a green CI run on `main` has
   built a site for this commit. Then it publishes to npm, confirms the registry has every
   version, and promotes that site to production.

If the promote fails after the publish succeeded, re-run the failed `deploy-site` job,
or run **Promote to production** with the release commit's sha. Promote to production
also ships a docs-only fix without a release, but anything merged to `main` since the
last release goes with it. The run warns when that includes pending changesets.

[The changelog page](https://uiorganized.com/docs/foundations/changelog) dates each
release from `manifest/release-dates.json`. Publishing pushes one git tag per package,
and those tags are the real record of _when_ a release happened, since Changesets writes
no dates into `CHANGELOG.md`. The tags don't exist until the publish, which comes after
production's site was built, so `pnpm version-packages` writes today's date for each
version it bumps. After publishing, swap those for the tag dates:

```bash
git pull --tags
pnpm generate:release-dates   # → manifest/release-dates.json
```

That only changes anything when the publish fell on a different day from the Version
Packages PR, and the correction reaches production with the next release.

## Roadmap

- **Test coverage reporting** — `@vitest/coverage-v8` is not installed yet, so `/coverage`
  on the site is still a placeholder.
- **A repo-wide Prettier pass** — the repo has a `.prettierrc` it has never been formatted
  against (~530 files). Until that lands as its own commit, the lint gate reports formatting
  on changed files rather than blocking on it.
- **Interaction specs for the remaining components** — every component is covered by the
  generic keyboard contract; the hand-written behaviour specs in
  `apps/storybook/interaction/` cover the components with real state machines so far.
