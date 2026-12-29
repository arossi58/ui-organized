/**
 * Get started — install, wire up the stylesheets, render a component.
 *
 * This page exists because the site had no install instructions at all: `/docs`
 * went Introduction → Foundations → components, and the only setup guidance
 * anywhere shipped inside the Theme Builder's export zip, where it was both
 * hard to find and wrong. Everything here has been
 * checked against a real app build, so the snippets are copy-paste correct.
 *
 * The four libraries differ in exactly the places a reader copies from, so the
 * code is per framework (`getStartedSnippets.ts`) and switches with the same
 * control the component pages use. Picking Vue here keeps Vue on every page.
 */
import { Link } from "react-router-dom";
import { FRAMEWORK_INFO } from "@ui-organized/code-connect/browser";
import { CodeBlock, DocsPageHeader, DocsProse, DocsSection } from "../components";
import { FrameworkSwitcher, useDocsFramework } from "../frameworks";
import styles from "../components/content.module.css";
import { ANGULAR_VITE_CONFIG, ANGULAR_VITE_ENTRY, OWN_WHY, RESET_LAYER_CSS, SETUP } from "./getStartedSnippets";
import { pageCss } from "./pageCss";

const PEERS = {
  react: (
    <>
      <code>react</code> and <code>react-dom</code> (&ge;18) are peer dependencies.
    </>
  ),
  svelte: (
    <>
      <code>svelte</code> (&ge;5.20) is a peer dependency. Components bind the Svelte way, with{" "}
      <code>bind:value</code> and <code>bind:open</code>.
    </>
  ),
  vue: (
    <>
      <code>vue</code> (&ge;3.5) is a peer dependency. Listen with <code>@value-change</code>, or
      use <code>v-model</code>.
    </>
  ),
  angular: (
    <>
      <code>@angular/core</code>, <code>@angular/common</code>, <code>@angular/forms</code> and{" "}
      <code>@angular/cdk</code> (&ge;21) are peer dependencies. Form controls work with{" "}
      <code>[(ngModel)]</code> and <code>[formControl]</code> out of the box.
    </>
  ),
} as const;

const INDEX_HTML = `<!-- index.html -->
<html lang="en" data-theme="light">`;

const FONT_LINKS = `<!-- index.html: in <head>, before your stylesheets -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap">`;

const TOGGLE = `document.documentElement.setAttribute('data-theme', 'dark')`;

const CLI_APPLY = `npx @ui-organized/cli theme ~/Downloads/my-theme.zip`;
const CLI_PRESET = `npx @ui-organized/cli theme soft`;

const NEXT_PROVIDERS = `// app/providers.tsx
'use client'

import type { ReactNode } from 'react'
import { IconProvider } from '@ui-organized/react'
import { registerIcons } from '@ui-organized/react/icons/lucide'
import { ChevronDown, RefreshCw, Trash2 } from 'lucide-react'

import { iconConfig } from './icons'

registerIcons({ ChevronDown, RefreshCw, Trash2 })

export function Providers({ children }: { children: ReactNode }) {
  return <IconProvider {...iconConfig}>{children}</IconProvider>
}`;

const NEXT_LAYOUT = `// app/layout.tsx, a Server Component
import type { ReactNode } from 'react'
import '@ui-organized/tokens/variables.css'
import '@ui-organized/react/styles'
import './styles/theme.css'
import './globals.css'

import { Providers } from './providers'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}`;

/**
 * The starters (templates/ in the repo). The zips are built with the site
 * (scripts/build-starters.mjs) and the degit copies are pushed to the
 * `starters` branch on each release, so both pin what is on npm.
 */
const createCommand = (framework: string) =>
  `npm create @ui-organized@latest my-app -- --framework ${framework}`;
const degitCommand = (framework: string) =>
  `npx degit arossi58/ui-organized/${framework}#starters my-app`;
const starterZip = (framework: string) => `/starters/ui-organized-${framework}-starter.zip`;

const NUXT_CONFIG = `// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ui-organized/vue/nuxt'],
  css: [
    '@ui-organized/tokens/variables.css',  // 1. token baseline
    '@ui-organized/vue/styles.css',        // 2. component styles
    '~/assets/theme.css',                  // 3. your theme, last so it wins
  ],
})`;

const NUXT_ICONS = `// app/plugins/ui-organized.ts
import { registerIcons } from '@ui-organized/vue/icons/lucide'
import { ChevronDown, RefreshCw, Trash } from '@lucide/vue'

registerIcons({ ChevronDown, RefreshCw, Trash })

export default defineNuxtPlugin(() => {})`;

const NUXT_BEFORE_MODULE = `// nuxt.config.ts, on 6.4 and earlier
export default defineNuxtConfig({
  build: { transpile: ['@ui-organized/vue', '@ark-ui/vue'] },
})`;

export function GetStartedPage() {
  const { framework } = useDocsFramework();
  const setup = SETUP[framework];
  const { label, packageName, language } = FRAMEWORK_INFO[framework];
  const isAngular = framework === "angular";
  const [firstIconPkg, ...otherIconPkgs] = setup.iconPackages;
  // The entry imports it relative to `src/`; Angular lists it from the root.
  const ownImport = setup.imports.find((row) => row.why === OWN_WHY)?.path ?? "./index.css";
  const ownStylesheet = ownImport.startsWith("./") ? `src/${ownImport.slice(2)}` : ownImport;

  return (
    <>
      <DocsPageHeader
        title="Get started"
        lede={
          <>
            How to get started with UI Organized for each library.
          </>
        }
      />

      <DocsProse>
        <FrameworkSwitcher label="Framework" />

        <DocsSection title="Start from a template">
          <p>
            A new {label} app with everything on this page already done. Your theme lives in{" "}
            <code>src/theme/</code>, and nothing outside that folder depends on which theme it is.
          </p>
          <CodeBlock title="Create an app" code={createCommand(framework)} language="sh" />
          <p>
            Add <code>--with table,charts,blocks</code> for the data table, charts and page
            sections, or leave the options off to be asked. <code>--theme</code> picks the theme
            it starts with: a <Link to="/docs/theming#pre-made-themes">pre-made one</Link> by
            name, such as <code>--theme soft</code>, or a Theme Builder export.{" "}
            <code>--agents</code> sets up AI coding
            agents too (see <Link to="/docs/use-with-ai">Use with AI</Link>). It installs the
            packages for you. You can also{" "}
            <a href={starterZip(framework)} download>
              download the {label} starter
            </a>{" "}
            as a zip, or copy it with degit:
          </p>
          <CodeBlock code={degitCommand(framework)} language="sh" />
          <p>
            A download or a degit copy needs <code>npm install</code> first. Then run{" "}
            <code>{isAngular ? "npm start" : "npm run dev"}</code>. To change the theme, replace{" "}
            <code>src/theme/</code> with a <Link to="/tools/theme-builder">Theme Builder</Link>{" "}
            export, or run <code>{CLI_APPLY}</code> or <code>{CLI_PRESET}</code>. The rest of this page is what the template
            already did, for adding UI Organized to an app you have.
          </p>
        </DocsSection>

        <DocsSection title="Install">
          <CodeBlock title={`Install the ${label} library`} code={setup.install} language="sh" />
          <p>{PEERS[framework]}</p>
          <CodeBlock title="Install the data table (optional)" code={setup.table.install} language="sh" />
          <p>
            The table library requires one more stylesheet:
          </p>
          <CodeBlock
            title={isAngular ? "Add the data table stylesheet" : "Import the data table stylesheet"}
            code={setup.table.styles}
            language={setup.table.stylesLanguage ?? "ts"}
          />
          <CodeBlock title="Install the charts (optional)" code={setup.charts.install} language="sh" />
          <p>
            The charts need their stylesheet too:
          </p>
          <CodeBlock
            title={isAngular ? "Add the charts stylesheet" : "Import the charts stylesheet"}
            code={setup.charts.styles}
            language={setup.charts.stylesLanguage ?? "ts"}
          />
          {setup.charts.note && <p>{setup.charts.note}</p>}
          <CodeBlock
            title="Install the blocks (optional)"
            code={setup.blocks.install}
            language="sh"
          />
          <p>The blocks have a stylesheet of their own as well:</p>
          <CodeBlock
            title={isAngular ? "Add the blocks stylesheet" : "Import the blocks stylesheet"}
            code={setup.blocks.styles}
            language={setup.blocks.stylesLanguage ?? "ts"}
          />
          <p>
            Icons come from one of {setup.iconPackages.length === 2 ? "two" : "three"} libraries.
            Install whichever set you picked in the <Link to="/tools">Theme Builder</Link>:
          </p>
          <CodeBlock
            title="Install an icon library"
            code={`npm install ${firstIconPkg}\n# or ${otherIconPkgs.join(", or ")}`}
            language="sh"
          />
          {isAngular && (
            <p className={styles.propNote}>
              Pin the Angular packages to your Angular major. These commands are for Angular 21,
              which the library is tested on; unpinned, npm reaches for the newest major and stops
              with <code>ERESOLVE</code>. Icons too: <code>@ng-icons</code> 35 and later need
              Angular 22, so on Angular 21 install the 34 line,{" "}
              <code>npm install {firstIconPkg}@34</code>.
            </p>
          )}
          {isAngular && (
            <p className={styles.propNote}>
              It works on Angular 22 too. Install <code>@angular/cdk@^22</code> and{" "}
              <code>@angular/forms@^22</code> instead, and the current <code>@ng-icons</code>.
              Angular 22's CLI needs Node 24.15 or later.
            </p>
          )}
        </DocsSection>

        <DocsSection title="Add your theme">
          <CodeBlock
            code={`${CLI_APPLY}\n# or a pre-made theme, by name\n${CLI_PRESET}`}
            language="sh"
          />
          <p>
            The CLI writes <code>theme.css</code>, <code>theme.json</code>, <code>fonts.ts</code>{" "}
            and <code>icons.ts</code> where your project keeps them, after checking the theme
            covers every token the
            components read. It finishes by printing the stylesheet, mode, icon and font steps
            for {label}, with your theme's values filled in. Add <code>--dry-run</code> to see the
            plan without writing. If the project has more than one <code>theme.css</code> and
            nothing shows which one the app loads, it stops and asks for{" "}
            <code>--out &lt;dir&gt;</code> instead of guessing.
          </p>
          {framework !== "react" && (
            <p className={styles.propNote}>
              <code>icons.ts</code> imports nothing, so {label} takes the same file as React. The
              CLI prints {label}'s provider reading from it; see{" "}
              <a href="#set-up-icons">Set up icons</a>.
            </p>
          )}
        </DocsSection>

        <DocsSection title="Wire up the stylesheets">
          {setup.stylesConfig && (
            <>
              <p>
                The Angular CLI takes global stylesheets in <code>angular.json</code>, not as
                imports. List them in this order:
              </p>
              <CodeBlock
                title={setup.stylesConfig.title}
                code={setup.stylesConfig.code}
                language={setup.stylesConfig.language}
              />
              <p>
                Your entry file keeps one import, the icon set, which is code and not a
                stylesheet:
              </p>
            </>
          )}
          <CodeBlock code={setup.entry} language={setup.entryLanguage} />

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Import</th>
                  <th scope="col">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {setup.imports.map((row) => (
                  <tr key={row.path}>
                    <td>
                      <span className={styles.propName}>{row.path}</span>
                    </td>
                    <td>{row.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p>
            <code>{packageName}/styles</code> and <code>{packageName}/styles.css</code> resolve to
            the same file.{" "}
            {framework === "svelte" || framework === "vue" ? (
              <>
                Use the <code>.css</code> spelling: TypeScript 6 checks side-effect imports by
                default, and the bare <code>/styles</code> subpath ships no type declarations, so{" "}
                {framework === "vue" ? <code>vue-tsc</code> : <code>svelte-check</code>} rejects it.
              </>
            ) : (
              <>Both subpaths are exported, so use whichever spelling your bundler prefers.</>
            )}
          </p>
          {(framework === "svelte" || framework === "vue") && (
            <p>
              Line 2 is optional. Each component imports its own stylesheet, and the library imports
              the typography and base rules they share, so without it your bundle carries the CSS
              for only the components you use. Import <code>{packageName}/styles.css</code> to load
              every component's styles up front, in the order above.
            </p>
          )}
          <h3 className={styles.sectionSub}>Your CSS wins</h3>
          <p>
            Every stylesheet the library ships, the token baseline included, sits in one cascade
            layer, <code>ui-organized</code>. CSS outside any layer outranks every layer, so your
            theme and your own rules beat the library's, whatever their specificity and wherever
            they load.
          </p>
          <p>
            That goes for page-wide resets too. Outside a layer, <code>a {"{ color: inherit }"}</code>{" "}
            or Tailwind 3's preflight would beat the components' own styles. Put a reset in a layer
            ordered before the library's, and declare that order before any stylesheet loads:
          </p>
          <CodeBlock code={RESET_LAYER_CSS} language="css" />
          <p>
            With Tailwind 4, declare <code>@layer theme, base, ui-organized, components, utilities;</code>{" "}
            first instead, so its preflight sits below the library and its utilities above it.
            {isAngular && (
              <>
                {" "}
                <code>overlay.css</code> is the one stylesheet outside the layer, because its rule
                has to beat the CDK's own, so keep it after <code>overlay-prebuilt.css</code>.
              </>
            )}
          </p>
          {isAngular && (
            <p className={styles.propNote}>
              Expect <code>ng build</code> to go over budget. A new app warns at 500&nbsp;kB and
              fails at 1&nbsp;MB. The stylesheets and a data table come to about 950&nbsp;kB, and
              adding the charts takes the app to about 1.3&nbsp;MB, which fails the build. Raise
              both limits under <code>budgets</code> in <code>angular.json</code>, for example to
              2&nbsp;MB and 2.5&nbsp;MB, as the starter does. A new app with the table, the charts and
              the blocks comes to about 1.6&nbsp;MB.
            </p>
          )}
        </DocsSection>

        <DocsSection title="Set up icons">
          <CodeBlock code={setup.iconRegister} language="ts" />
          <p>
            {isAngular ? (
              <>
                Then set how icons draw with <code>provideIconConfig</code> in your app's providers:
              </>
            ) : (
              <>
                And <code>IconProvider</code>, around your app, configures how it draws:
              </>
            )}
          </p>
          <CodeBlock code={setup.iconConfig} language={setup.iconConfigLanguage} />

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Option</th>
                  <th scope="col">What it does</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <span className={styles.propName}>library</span>
                  </td>
                  <td>
                    Which registered set to draw from. Has to match the subpath
                    you imported.
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className={styles.propName}>
                      {framework === "vue" ? "icon-style" : "style"}
                    </span>
                  </td>
                  <td>
                    <code>outline</code> or <code>solid</code>. Falls back to outline per icon where a library has no solid icons.
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className={styles.propName}>strokeAdjustment</span>
                  </td>
                  <td>
                    Thins the stroke as icons scale up, so a 48px icon doesn't
                    read heavier than a 16px one. For stroke icons only.
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className={styles.propName}>baseSize</span> /{" "}
                    <span className={styles.propName}>baseStroke</span>
                  </td>
                  <td>
                    The reference size and stroke that adjustment is measured from. At{" "}
                    <code>baseSize</code> the stroke is exactly <code>baseStroke</code>. 24 / 2
                    matches Lucide's and Tabler's native weight.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3 className={styles.sectionSub}>Using them</h3>
          <p>
            {isAngular ? (
              <>
                <code>uioIcon</code> takes a name, and components with icons, like{" "}
                <code>uioButton</code>, take the same names on their <code>icon</code> input.
              </>
            ) : (
              <>
                <code>Icon</code> takes a name; components that carry icons take the same names on
                an <code>icon</code> prop.
              </>
            )}{" "}
            Pass <code>label</code> when the icon carries meaning on its own. Without it the icon is treated as decorative and hidden from assistive tech.
          </p>
          <CodeBlock code={setup.iconUsage} language={isAngular ? "html" : language} />
          <p>
            The icon names come directly from the library names. <code>ChevronDown</code> becomes{" "}
            <code>chevron-down</code>. A few exports with runs of digits can't be read back
            unambiguously, so register those under the name directly, as in{" "}
            <code>{"{ 'arrow-down-0-1': ArrowDown01 }"}</code>. Or skip registration and pass the
            icon straight through:
          </p>
          <CodeBlock code={setup.iconDirect} language={language} />
        </DocsSection>

        <DocsSection title="Set light or dark mode">
          <CodeBlock code={INDEX_HTML} language="html" />
          <p>
            A theme's <code>:root</code> block is one specific mode. Setting the attribute in your HTML prevents a flash of the wrong mode, with no JavaScript involved.
          </p>
        </DocsSection>

        <DocsSection title="Load the fonts">
          <CodeBlock code={FONT_LINKS} language="html" />
          <p>
            Skip it and you get the theme's <em>metrics</em> (every size, weight and line-height
            exactly right) in whatever fallback the browser picks. That looks deliberate, which is
            why it ships by accident. Don't check by eye: <code>document.fonts.size</code> is{" "}
            <code>0</code> when nothing loaded.
          </p>
        </DocsSection>

        <DocsSection title="Style the page">
          <CodeBlock code={pageCss(ownStylesheet)} language="css" />
          <p>
            The library styles its components, not the page around them. Without this, text
            outside a component renders in the browser's default serif, and in dark mode the
            components sit on a white page. Reading tokens rather than fixed values means the
            page follows your theme and switches with <code>data-theme</code>.
          </p>
        </DocsSection>

        <DocsSection title="Render something">
          <CodeBlock code={setup.app} language={setup.appLanguage} />
          <p>Switch modes at runtime by setting the attribute. There is nothing to re-import:</p>
          <CodeBlock code={TOGGLE} language="ts" />
          <p>
            That's a DOM mutation, so nothing re-renders. Components resolve their colors through
            CSS and update immediately; code that reads <em>resolved</em> token values needs a{" "}
            <code>MutationObserver</code> on <code>data-theme</code>.
          </p>
        </DocsSection>

        {framework === "react" && (
          <DocsSection title="Next.js and Server Components">
            <p>
              Every file in the React packages starts with <code>"use client"</code>, so a Server
              Component, such as a page in the Next.js App Router, can import and render the
              components directly. In a Server Component, only render them:
            </p>
            <ul>
              <li>
                Props have to be serializable: strings, numbers, plain objects and arrays, and JSX.
                Event handlers, a table's <code>getRowId</code> or <code>cell</code>, and a chart's
                formatter functions can only be passed from a Client Component.
              </li>
              <li>
                Every other export is a client reference there, not the real value. Calling{" "}
                <code>registerIcons</code> or a hook throws, and a constant such as{" "}
                <code>DEFAULT_PAGE_SIZE</code> isn't its value. Use them in a file that starts with{" "}
                <code>"use client"</code>.
              </li>
            </ul>
            <p>
              Register icons in a Client Component that the root layout renders around your app. An
              icon-set import in <code>app/layout.tsx</code> itself never runs where the components
              render, so <code>Icon</code> would render nothing. And keep it in the root layout: the
              server shares one icon registry across requests, so icons registered under one route
              reach other routes' server HTML, and those pages fail to hydrate.
            </p>
            <CodeBlock code={NEXT_PROVIDERS} language="tsx" />
            <CodeBlock code={NEXT_LAYOUT} language="tsx" />
            <p className={styles.propNote}>
              Versions 6.4 and earlier don't have the directive. With those, re-export the
              components you use from a file of your own that starts with <code>"use client"</code>,
              and import them from there.
            </p>
          </DocsSection>
        )}

        {isAngular && (
          <DocsSection
            title="Using Vite instead"
            subtitle="Possible, but the Angular CLI is the path we recommend."
          >
            <p>
              Vite has no <code>angular.json</code>, so the stylesheets go back to being imports in{" "}
              <code>main.ts</code>, in the same order. Vite runs Angular in JIT mode, so the
              compiler loads first:
            </p>
            <CodeBlock code={ANGULAR_VITE_ENTRY} language="ts" />
            <p>And it needs two settings the Angular CLI handles for you:</p>
            <CodeBlock code={ANGULAR_VITE_CONFIG} language="ts" />
            <p className={styles.propNote}>
              JIT mode changes how your own components compile, not just the library's. Signal{" "}
              <code>input()</code>s you declare aren't registered, so nothing binds to them, and
              constructor injection fails because esbuild emits no parameter types. Use{" "}
              <code>inject()</code> instead. If either matters to your app, use the Angular CLI.
            </p>
          </DocsSection>
        )}

        {framework === "vue" && (
          <DocsSection title="Nuxt">
            <p>
              Add the module to <code>nuxt.config.ts</code>. Each component imports its own
              stylesheet, and Nuxt's server leaves dependencies to Node, which can't load a{" "}
              <code>.css</code> file, so without it every page answers 500 with{" "}
              <code>Unknown file extension ".css"</code>.
            </p>
            <CodeBlock code={NUXT_CONFIG} language="ts" />
            <p>
              The module adds <code>@ui-organized/vue</code> and <code>@ark-ui/vue</code> to{" "}
              <code>build.transpile</code>, so Nuxt bundles them, and that covers the data table,
              charts and blocks too. It does nothing else: the stylesheets go in <code>css</code>,
              in the order from <a href="#wire-up-the-stylesheets">Wire up the stylesheets</a>.
            </p>
            <p>
              Register icons in a plugin, which runs on the server and in the browser, and put{" "}
              <code>IconProvider</code> in <code>app.vue</code>, around{" "}
              <code>{"<NuxtPage />"}</code>:
            </p>
            <CodeBlock code={NUXT_ICONS} language="ts" />
            <p className={styles.propNote}>
              Versions 6.4 and earlier have no module. List the two packages yourself. Both are
              needed: with only the first, <code>nuxt dev</code> works, but the production server
              can fail with <code>ERR_MODULE_NOT_FOUND</code> for an <code>@ark-ui/vue</code> file.
            </p>
            <CodeBlock code={NUXT_BEFORE_MODULE} language="ts" />
          </DocsSection>
        )}

        <DocsSection title="Next">
          <ul>
            <li>
              <Link to="/docs/theming">Theming</Link> covers generating a theme, overriding tokens
              by hand, or building the Theme Builder's theme.json with the Vite plugin.
            </li>
            <li>
              <Link to="/docs/foundations/color">Foundations → Color</Link> is the palette and the
              semantic roles your components actually reference.
            </li>
            <li>
              Any component in the sidebar for live examples, props and an Inspect view. Code
              samples follow the framework you picked here.
            </li>
            <li>
              <Link to="/docs/use-with-ai">Use with AI</Link> sets up your coding agent with the
              real components and tokens.
            </li>
          </ul>
        </DocsSection>
      </DocsProse>
    </>
  );
}
